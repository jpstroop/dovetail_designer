from collections.abc import Iterable
from functools import partial
from pathlib import Path
from xml.etree.ElementTree import Element
from xml.etree.ElementTree import SubElement
from xml.etree.ElementTree import parse
from xml.etree.ElementTree import register_namespace

from build123d import Compound
from build123d import ExportSVG
from build123d import LineType
from build123d import Vector
from build123d import export_step
from build123d import export_stl

from dovetail_designer.atomic_write import write_atomically
from dovetail_designer.config.design import Design
from dovetail_designer.config.export_format import ExportFormat
from dovetail_designer.config.view import View
from dovetail_designer.drawing.layout_view import DIMENSIONS_LABEL
from dovetail_designer.drawing.layout_view import LayoutView
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.corner import Corner

_EYE = Vector(-1.0, -1.0, 1.0).normalized()
_HIDDEN_GRAY = "#969696"
_INK = "#000000"
_OUTLINE_WEIGHT = 0.2
_DIMENSION_WEIGHT = 0.05
_SVG_NAMESPACE = "http://www.w3.org/2000/svg"
_INKSCAPE_NAMESPACE = "http://www.inkscape.org/namespaces/inkscape"
_TAIL_LAYER = "tail-board"
_PIN_LAYER = "pin-board"
_LAYOUT_LAYER = "layout"
_PAPER_LAYER = "background"
_PAPER = "#ffffff"
_SODIPODI_NAMESPACE = "http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"
_LOCKED = f"{{{_SODIPODI_NAMESPACE}}}insensitive"

register_namespace("", _SVG_NAMESPACE)
register_namespace("inkscape", _INKSCAPE_NAMESPACE)
register_namespace("sodipodi", _SODIPODI_NAMESPACE)


def _write_svg(assembly: Compound, path: Path) -> bool:
    bounds = assembly.bounding_box()
    center = bounds.center()
    visible, hidden = assembly.project_to_viewport(
        center + _EYE * (bounds.diagonal * 2), viewport_up=(0, 0, 1), look_at=center
    )
    drawing = ExportSVG(margin=5)
    drawing.add_layer("visible", line_weight=0.35)
    drawing.add_layer(
        "hidden", line_color=_HIDDEN_GRAY, line_weight=0.18, line_type=LineType.DASHED
    )
    drawing.add_shape(visible, layer="visible")
    drawing.add_shape(hidden, layer="hidden")
    drawing.write(path)
    _finish_drawing(path, None, ())
    return True


def _finish_drawing(path: Path, wrapper_label: str | None, layers: Iterable[str]) -> None:
    tree = parse(path)
    root = tree.getroot()
    group = f"{{{_SVG_NAMESPACE}}}g"
    mode = f"{{{_INKSCAPE_NAMESPACE}}}groupmode"
    label = f"{{{_INKSCAPE_NAMESPACE}}}label"
    if wrapper_label is not None:
        names = set(layers)
        wrapper = root.find(group)
        if wrapper is None:
            raise DovetailError(f"{path} has no drawing group to mark as a layer")
        wrapper.set(mode, "layer")
        wrapper.set(label, wrapper_label)
        for layer in wrapper.iter(group):
            name = layer.get("id")
            if name in names:
                layer.set(mode, "layer")
                layer.set(label, name)
    x, y, width, height = root.get("viewBox", "").split()
    paper = Element(group, {mode: "layer", label: _PAPER_LAYER, _LOCKED: "true"})
    SubElement(
        paper,
        f"{{{_SVG_NAMESPACE}}}rect",
        {"x": x, "y": y, "width": width, "height": height, "fill": _PAPER},
    )
    root.insert(0, paper)
    tree.write(path, encoding="utf-8", xml_declaration=True)


def _write_layout(view: LayoutView, path: Path) -> bool:
    drawing = ExportSVG(margin=5)
    drawing.add_layer(_TAIL_LAYER, fill_color=view.tail_color, line_weight=_OUTLINE_WEIGHT)
    drawing.add_layer(_PIN_LAYER, fill_color=view.pin_color, line_weight=_OUTLINE_WEIGHT)
    drawing.add_layer(
        DIMENSIONS_LABEL, fill_color=_INK, line_color=_INK, line_weight=_DIMENSION_WEIGHT
    )
    drawing.add_shape(view.tails, layer=_TAIL_LAYER)
    drawing.add_shape(view.pins, layer=_PIN_LAYER)
    drawing.add_shape(view.dimensions, layer=DIMENSIONS_LABEL)
    drawing.write(path)
    _finish_drawing(path, _LAYOUT_LAYER, (_TAIL_LAYER, _PIN_LAYER, DIMENSIONS_LABEL))
    return True


def export(
    corner: Corner, layout: LayoutView, design: Design, directory: Path, stem: str
) -> tuple[Path, ...]:
    """Write the design's configured views and formats.

    STEP and SVG files are written per view (``<stem>-<view>.<ext>``); STL files are
    written per board (``<stem>-tail-board.stl`` and ``<stem>-pin-board.stl``). With SVG,
    the dimensioned layout of the tail board's face is also written to
    ``<stem>-layout.svg``, with the boards and the dimensions on separate Inkscape layers.
    Each file is written to a temporary name first, then renamed into place.

    Args:
        corner: The assembled corner.
        layout: The joint's dimensioned layout view.
        design: The design whose render options apply.
        directory: Output directory, created if missing.
        stem: File name prefix.

    Returns:
        The written paths.

    Raises:
        DovetailError: If an exporter reports failure.
    """
    directory.mkdir(parents=True, exist_ok=True)
    formats = design.render.exports
    written: list[Path] = []
    for view in design.render.views:
        placed = corner if view is View.ASSEMBLED else corner.exploded(design.explode_gap)
        assembly = placed.compound()
        if ExportFormat.STEP in formats:
            step_path = directory / f"{stem}-{view}.step"
            written.append(write_atomically(step_path, partial(export_step, assembly)))
        if ExportFormat.SVG in formats:
            svg_path = directory / f"{stem}-{view}.svg"
            written.append(write_atomically(svg_path, partial(_write_svg, assembly)))
    if ExportFormat.SVG in formats:
        layout_path = directory / f"{stem}-layout.svg"
        written.append(write_atomically(layout_path, partial(_write_layout, layout)))
    if ExportFormat.STL in formats:
        for name, board in (("tail", corner.tail_board), ("pin", corner.pin_board)):
            stl_path = directory / f"{stem}-{name}-board.stl"
            written.append(write_atomically(stl_path, partial(export_stl, board)))
    return tuple(written)


__all__ = ["export"]
