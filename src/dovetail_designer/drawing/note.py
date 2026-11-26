from dataclasses import dataclass
from typing import Literal

from dovetail_designer.drawing.dimension import Point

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


__all__ = ["Anchor", "Note"]
