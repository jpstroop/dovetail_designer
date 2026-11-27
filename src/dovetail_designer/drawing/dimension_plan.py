from collections.abc import Callable
from collections.abc import Iterable
from dataclasses import dataclass
from itertools import pairwise
from math import copysign
from math import hypot
from typing import Literal

from dovetail_designer.config.design import Design
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import Units
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.geometry.proud_chamfer import proud_chamfer
from dovetail_designer.spacing.pin_layout import PinLayout

type Point = tuple[float, float]


@dataclass(frozen=True, slots=True)
class Dimension:
    """A labeled measurement between two points of the layout drawing.

    The drawing's ``u`` axis runs across the pin board's thickness, with the pin board's
    outside face at ``u = 0`` and the tail board to the left; ``v`` runs up the width.

    Attributes:
        start: First measured point.
        end: Second measured point.
        offset: Distance from the measured points to the dimension line; positive is to
            the right when looking from ``start`` to ``end``.
        label: Text shown on the dimension line.
    """

    start: Point
    end: Point
    offset: float
    label: str


type Anchor = Literal["start", "middle", "end"]


@dataclass(frozen=True, slots=True)
class Note:
    """A line of text on the layout drawing.

    Attributes:
        position: Where the text sits, in drawing coordinates; vertically it is the center.
        text: The text.
        anchor: Which part of the text is at ``position``: its start, middle or end.
    """

    position: Point
    text: str
    anchor: Anchor = "middle"


FONT_RATIO = 1 / 50
_GLYPH_WIDTH = 0.62
_LABEL_ALLOWANCE = 1.6
_COLUMN_SPACING = 2.2
_NOTE_SPACING = 1.6
_SAME = 1e-6
_OUTSIDE_GAP = 0.9


def _edges(values: Iterable[float]) -> tuple[float, ...]:
    edges: list[float] = []
    for value in sorted(values):
        if not edges or value - edges[-1] > _SAME:
            edges.append(value)
    return tuple(edges)


def _text_width(text: str, font_size: float) -> float:
    return font_size * len(text) * _GLYPH_WIDTH


def _label_length(label: str, font_size: float) -> float:
    return _text_width(label, font_size) + font_size * _LABEL_ALLOWANCE


def _outside_label(start: Point, end: Point, offset: float, label: str, font_size: float) -> Note:
    along_u, along_v = end[0] - start[0], end[1] - start[1]
    length = hypot(along_u, along_v)
    side = copysign(1.0, offset)
    out_u, out_v = side * along_v / length, -side * along_u / length
    clear = abs(offset) + font_size * _OUTSIDE_GAP
    position = ((start[0] + end[0]) / 2 + out_u * clear, (start[1] + end[1]) / 2 + out_v * clear)
    anchor: Anchor = "start" if out_u > 0 else "end" if out_u < 0 else "middle"
    return Note(position, label, anchor)


def _chain(
    edges: tuple[float, ...],
    place: Callable[[float], Point],
    first: float,
    step: float,
    font_size: float,
    units: Units,
) -> tuple[list[Dimension], list[Note]]:
    dimensions: list[Dimension] = []
    labels: list[Note] = []
    for low, high in pairwise(edges):
        label = Length(high - low).format(units)
        start, end = place(low), place(high)
        if high - low >= _label_length(label, font_size):
            dimensions.append(Dimension(start, end, first, label))
        else:
            dimensions.append(Dimension(start, end, first + step, ""))
            labels.append(_outside_label(start, end, first + step, label, font_size))
    return dimensions, labels


@dataclass(frozen=True, slots=True)
class DimensionPlan:
    """Every dimension and note of a joint's layout drawing.

    Chains run along the baseline and along the end (the pins' narrow faces and the tails'
    wide ends), each giving every pin, tail and miter width; a label too long for its
    segment moves out to a second column, unlabeled, with its label written beside it.
    The overall width, the tail length, any lap and
    any proud allowance run along the top, and notes give the slope and any chamfer.

    Attributes:
        font_size: Text height, in millimeters.
        dimensions: The dimensions.
        notes: The notes.
    """

    font_size: float
    dimensions: tuple[Dimension, ...]
    notes: tuple[Note, ...]

    @staticmethod
    def of(design: Design, frame: JointFrame, layout: PinLayout) -> DimensionPlan:
        """Plan the dimensions of a fitted joint.

        Args:
            design: The design.
            frame: The design's joint frame.
            layout: Pins fitted to the frame.

        Returns:
            The plan.
        """
        units = design.units
        width = float(design.width)
        font_size = width * FONT_RATIO
        spacing = font_size * _COLUMN_SPACING
        baseline = -float(design.pin_board.thickness)
        end = -frame.tail_start
        right = frame.tail_proud
        baseline_edges = _edges(
            [0.0, width, *(edge for pin in layout.pins for edge in (pin.low, pin.high))]
        )
        end_edges = _edges(
            [0.0, width, *(edge for pin in layout.pins for edge in pin.edges_at(layout.inset))]
        )
        top_edges = _edges([baseline, end, 0.0, right])
        end_chain = _chain(
            end_edges, lambda v: (end, v), right - end + spacing, spacing, font_size, units
        )
        chains = (
            _chain(baseline_edges, lambda v: (baseline, v), -spacing, -spacing, font_size, units),
            end_chain,
            _chain(top_edges, lambda u: (u, width), -spacing, -spacing, font_size, units),
        )
        beside = max((_text_width(note.text, font_size) for note in end_chain[1]), default=0.0)
        clear = 3 * spacing + (font_size * _OUTSIDE_GAP + beside if end_chain[1] else 0.0)
        overall = Dimension((right, 0.0), (right, width), clear, design.width.format(units))
        dimensions = (*(item for chain, _ in chains for item in chain), overall)
        labels = tuple(note for _, notes in chains for note in notes)
        slope = design.slope
        lines = [f"slope {slope} ({slope.angle_degrees:.1f}\N{DEGREE SIGN})"]
        chamfer = proud_chamfer(design, frame, layout)
        if chamfer > 0:
            lines.append(f"proud ends chamfered {chamfer.format(units)}")
        if units is Units.INCH:
            lines.append('~ marks sizes rounded to the nearest 1/64"')
        notes = tuple(
            Note((baseline, -spacing - index * font_size * _NOTE_SPACING), line)
            for index, line in enumerate(lines)
        )
        return DimensionPlan(font_size=font_size, dimensions=dimensions, notes=(*labels, *notes))


__all__ = ["FONT_RATIO", "Anchor", "Dimension", "DimensionPlan", "Note", "Point"]
