from pathlib import Path
from xml.etree.ElementTree import parse

from pytest import raises

from dovetail_designer.config.design import Design
from dovetail_designer.config.export_format import ExportFormat
from dovetail_designer.config.render_options import RenderOptions
from dovetail_designer.config.view import View
from dovetail_designer.drawing.layout_view import LayoutView
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.corner_builder import build_corner
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.render.exporter import _finish_drawing
from dovetail_designer.render.exporter import export
from tests.factories import make_design

_INKSCAPE = "http://www.inkscape.org/namespaces/inkscape"
_SODIPODI = "http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"


def _export(design: Design, directory: Path) -> tuple[Path, ...]:
    frame, layout = JointFrame.layout(design)
    view = LayoutView.of(design, frame, layout)
    return export(build_corner(design, frame, layout), view, design, directory, "joint")


def test_writes_every_format_per_view(tmp_path: Path) -> None:
    options = RenderOptions(exports=tuple(ExportFormat))
    written = _export(make_design(render=options), tmp_path / "out")
    assert [path.name for path in written] == [
        "joint-assembled.step",
        "joint-assembled.svg",
        "joint-exploded.step",
        "joint-exploded.svg",
        "joint-layout.svg",
        "joint-tail-board.stl",
        "joint-pin-board.stl",
    ]
    assert all(path.stat().st_size > 0 for path in written)
    assert "<svg" in (tmp_path / "out" / "joint-exploded.svg").read_text()
    assert "tail board" in (tmp_path / "out" / "joint-assembled.step").read_text()
    assert sorted(path.name for path in (tmp_path / "out").iterdir()) == sorted(
        path.name for path in written
    )


def test_writes_only_requested_formats(tmp_path: Path) -> None:
    options = RenderOptions(views=(View.EXPLODED,), exports=(ExportFormat.STL,))
    written = _export(make_design(render=options), tmp_path)
    assert [path.name for path in written] == ["joint-tail-board.stl", "joint-pin-board.stl"]


def test_layout_drawing_has_inkscape_layers(tmp_path: Path) -> None:
    options = RenderOptions(exports=(ExportFormat.SVG,))
    _export(make_design(render=options), tmp_path)
    svg = (tmp_path / "joint-layout.svg").read_text()
    for layer in ("layout", "tail-board", "pin-board", "dimensions"):
        assert f'inkscape:groupmode="layer" inkscape:label="{layer}"' in svg
    assert svg.startswith("<?xml")


def test_layers_need_a_drawing_group(tmp_path: Path) -> None:
    path = tmp_path / "empty.svg"
    path.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" />')
    with raises(DovetailError, match="no drawing group"):
        _finish_drawing(path, "layout", ("dimensions",))


def test_every_drawing_is_on_white_paper(tmp_path: Path) -> None:
    options = RenderOptions(views=(View.EXPLODED,), exports=(ExportFormat.SVG,))
    _export(make_design(render=options), tmp_path)
    for name in ("joint-exploded.svg", "joint-layout.svg"):
        root = parse(tmp_path / name).getroot()
        paper = root[0]
        assert paper.get(f"{{{_INKSCAPE}}}label") == "background"
        assert paper.get(f"{{{_SODIPODI}}}insensitive") == "true"
        (rect,) = list(paper)
        assert rect.get("fill") == "#ffffff"
        box = " ".join(rect.get(key, "") for key in ("x", "y", "width", "height"))
        assert box == root.get("viewBox")
