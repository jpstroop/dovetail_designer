from collections.abc import Sequence
from dataclasses import dataclass

from build123d import Align
from build123d import Compound
from build123d import Draft
from build123d import ExtensionLine
from build123d import Face
from build123d import Location
from build123d import Mode
from build123d import Text
from build123d import Vector
from build123d import Wire
from build123d import trace

from dovetail_designer.config.design import Design
from dovetail_designer.config.species import species_color
from dovetail_designer.drawing.dimension_plan import Anchor
from dovetail_designer.drawing.dimension_plan import Dimension
from dovetail_designer.drawing.dimension_plan import DimensionPlan
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.geometry.joint_sections import JointSections
from dovetail_designer.spacing.pin_layout import PinLayout

REACH_RATIO = 0.35
DIMENSIONS_LABEL = "dimensions"
_ARROW_RATIO = 0.8
_LINE_RATIO = 0.06
_PAD_RATIO = 0.3
_EXTENSION_GAP_RATIO = 0.4
_ANCHORS: dict[Anchor, Align] = {"start": Align.MIN, "middle": Align.CENTER, "end": Align.MAX}


def _face(outline: Sequence[tuple[float, float]]) -> Face:
    return Face(Wire.make_polygon([Vector(u, v, 0.0) for u, v in outline]))


def _rectangle(u: tuple[float, float], v: tuple[float, float]) -> Face:
    return _face(((u[0], v[0]), (u[1], v[0]), (u[1], v[1]), (u[0], v[1])))


def _reading_down(dimension: Dimension) -> tuple[Vector, Vector, float]:
    start, end = Vector(*dimension.start), Vector(*dimension.end)
    if end.Y > start.Y:
        return end, start, -dimension.offset
    return start, end, dimension.offset


def _dimension_sketch(plan: DimensionPlan) -> Compound:
    size = plan.font_size
    draft = Draft(
        font_size=size,
        arrow_length=size * _ARROW_RATIO,
        line_width=size * _LINE_RATIO,
        pad_around_text=size * _PAD_RATIO,
        extension_gap=size * _EXTENSION_GAP_RATIO,
    )
    lines = [
        ExtensionLine([first, second], offset, draft, label=dimension.label)
        for dimension in plan.dimensions
        for first, second, offset in (_reading_down(dimension),)
    ]
    leaders = [
        trace(
            Wire.make_polygon([Vector(u, v, 0.0) for u, v in ordinate.leader], close=False),
            draft.line_width,
            mode=Mode.PRIVATE,
        )
        for ordinate in plan.ordinates
    ]
    notes = [
        Text(note.text, size, align=(_ANCHORS[note.anchor], Align.CENTER)).moved(
            Location((*note.position, 0.0))
        )
        for note in (*plan.notes, *(ordinate.note for ordinate in plan.ordinates))
    ]
    return Compound(children=[*lines, *leaders, *notes], label=DIMENSIONS_LABEL)


@dataclass(frozen=True, slots=True)
class LayoutView:
    """True-scale, dimensioned view of the tail board's outside face.

    Shapes lie on the XY plane in drawing coordinates: ``u`` (X) runs across the pin
    board's thickness with its outside face at ``u = 0`` and the tail board to the left;
    ``v`` (Y) runs up the width. This is the pattern marked out on the tail board.
    Labels on vertical dimensions read from top to bottom.

    Attributes:
        tails: Tail-board faces: the board, its tails, and any miter bands.
        pins: Pin-board faces: the pins and any lap.
        dimensions: Dimension lines and notes, as one labeled compound.
        tail_color: Fill color for the tail board.
        pin_color: Fill color for the pin board.
    """

    tails: tuple[Face, ...]
    pins: tuple[Face, ...]
    dimensions: Compound
    tail_color: str
    pin_color: str

    @staticmethod
    def of(design: Design, frame: JointFrame, layout: PinLayout) -> LayoutView:
        """Draw a fitted joint's layout.

        Args:
            design: The design.
            frame: The design's joint frame.
            layout: Pins fitted to the frame.

        Returns:
            The view.
        """
        sections = JointSections.of(design, frame, layout)
        baseline = float(design.pin_board.thickness)
        width = float(design.width)
        body = _rectangle((-baseline - REACH_RATIO * width, -baseline), (0.0, width))
        miters = (_rectangle((-baseline, 0.0), band) for band in sections.miters)
        tails = (_face([(-y, z) for y, z in section]) for section in sections.tails)
        pins = (_face([(-y, z) for y, z in section]) for section in sections.pins)
        return LayoutView(
            tails=(body, *miters, *tails),
            pins=tuple(pins),
            dimensions=_dimension_sketch(DimensionPlan.of(design, frame, layout)),
            tail_color=species_color(design.tail_species),
            pin_color=species_color(design.pin_species),
        )


__all__ = ["DIMENSIONS_LABEL", "REACH_RATIO", "LayoutView"]
