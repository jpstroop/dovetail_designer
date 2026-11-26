from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class LayoutPlan:
    """Pin widths and relative tail sizes, before they are fitted to the board.

    Attributes:
        pin_widths: Width of each pin at the baseline, bottom to top, end pins included.
        tail_weights: Relative width of each tail at the baseline, bottom to top.
    """

    pin_widths: tuple[float, ...]
    tail_weights: tuple[float, ...]


__all__ = ["LayoutPlan"]
