from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Pin:
    """One pin, located by its baseline edges along the joint width.

    An end pin's outer side runs straight along the board edge; every other side is sloped.

    Attributes:
        low: Lower edge at the baseline, in millimeters from the bottom of the board.
        high: Upper edge at the baseline, in millimeters from the bottom of the board.
        straight_low: Whether the lower side is straight (a bottom end pin).
        straight_high: Whether the upper side is straight (a top end pin).
    """

    low: float
    high: float
    straight_low: bool = False
    straight_high: bool = False

    @property
    def width(self) -> float:
        """Width at the baseline."""
        return self.high - self.low

    def edges_at(self, inset: float) -> tuple[float, float]:
        """Lower and upper edges where each sloped side has moved inward by ``inset``.

        Args:
            inset: Inward offset of each sloped side.

        Returns:
            The lower and upper edges.
        """
        low = self.low if self.straight_low else self.low + inset
        high = self.high if self.straight_high else self.high - inset
        return low, high


__all__ = ["Pin"]
