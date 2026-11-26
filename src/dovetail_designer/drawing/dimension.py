from dataclasses import dataclass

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


__all__ = ["Dimension", "Point"]
