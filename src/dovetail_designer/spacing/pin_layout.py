from dataclasses import dataclass
from itertools import pairwise

from dovetail_designer.config.length import Length
from dovetail_designer.config.units import Units
from dovetail_designer.errors import DovetailError
from dovetail_designer.spacing.layout_plan import LayoutPlan
from dovetail_designer.spacing.pin import Pin

MIN_GAP = Length(Units.INCH.millimeters / 16)
_SAME = 1e-9


@dataclass(frozen=True, slots=True)
class PinLayout:
    """Pins fitted across the dovetailed span of the joint, bottom to top.

    Attributes:
        pins: Pins in order from the bottom edge.
        inset: Inward offset of each sloped side between the baseline and the pins' narrow
            face, which is also how much each tail widens from its baseline to its end.
    """

    pins: tuple[Pin, ...]
    inset: float

    @property
    def tails(self) -> tuple[tuple[float, float], ...]:
        """Lower and upper baseline edges of each tail, bottom to top."""
        return tuple((below.high, above.low) for below, above in pairwise(self.pins))

    @staticmethod
    def resolve(
        plan: LayoutPlan, start: float, end: float, inset: float, cut_inset: float, units: Units
    ) -> PinLayout:
        """Fit a layout plan to the span between ``start`` and ``end``.

        Tails share whatever width the pins leave, in proportion to their weights. Every
        pin must leave at least ``MIN_GAP`` between the tails on either side of it (or
        between a tail and the board edge) at the end of the tail board, where the gap is
        narrowest and is sawn and chopped.

        Args:
            plan: Pin widths and tail weights.
            start: Lower edge of the dovetailed span, in millimeters.
            end: Upper edge of the dovetailed span, in millimeters.
            inset: Inward offset of each sloped side across the joint depth.
            cut_inset: Inward offset of each sloped side from the baseline to the end of
                the tail board, including any proud allowance.
            units: Units for error messages.

        Returns:
            The fitted layout.

        Raises:
            DovetailError: If the pins leave no room for tails, or a pin is too narrow to
                leave ``MIN_GAP`` between the tails at the end of the tail board.
        """
        span = end - start
        pin_total = sum(plan.pin_widths)
        tail_total = span - pin_total
        if tail_total <= 0:
            raise DovetailError(
                f"pins add up to {Length(pin_total).format(units)} at the baseline, leaving no "
                f"room for tails in {Length(span).format(units)}"
            )
        weight_total = sum(plan.tail_weights)
        last = len(plan.pin_widths) - 1
        pins: list[Pin] = []
        position = start
        for index, width in enumerate(plan.pin_widths):
            low = end - width if index == last else position
            pin = Pin(low, low + width, index == 0, index == last)
            low, high = pin.edges_at(cut_inset)
            if high - low < MIN_GAP - _SAME:
                sloped_sides = 2 - pin.straight_low - pin.straight_high
                needed = Length(MIN_GAP + sloped_sides * cut_inset).rounded_up(units).format(units)
                raise DovetailError(
                    f"pin {index + 1} is {Length(width).format(units)} at the baseline, which "
                    f"leaves {Length(max(high - low, 0.0)).format(units)} between the tails at "
                    f"the end of the tail board; make it at least {needed} at the baseline to "
                    f"leave {MIN_GAP.format(units)} to saw and chop"
                )
            pins.append(pin)
            if index < last:
                position = pin.high + tail_total * plan.tail_weights[index] / weight_total
        return PinLayout(pins=tuple(pins), inset=inset)


__all__ = ["MIN_GAP", "PinLayout"]
