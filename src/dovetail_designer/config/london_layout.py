from typing import Literal

from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.spaced_layout import EndPins
from dovetail_designer.config.spaced_layout import SpacedLayout
from dovetail_designer.config.units import Units
from dovetail_designer.spacing.layout_plan import LayoutPlan


class LondonLayout(SpacedLayout):
    """Very narrow interior pins between wide, equal tails.

    The waste between tails is chopped at the baseline, so the pins are usually as narrow
    as the narrowest chisel there, plus any clearance wanted for the sloping tail walls.

    Attributes:
        pin_width: Each interior pin's width at the baseline, often your narrowest
            chisel's width plus any clearance; 1/4" if left out.
        end_pins: End-pin rule; full if left out, since half of a pin this narrow is
            usually too narrow to cut.
    """

    type: Literal["london"] = "london"
    pin_width: PositiveLength = Length(0.25 * Units.INCH.millimeters)
    end_pins: EndPins = "full"

    def plan(self, defaults: LayoutDefaults) -> LayoutPlan:
        """Return equal narrow interior pins and equal tail weights.

        The tail count falls back on ``defaults``; the pin width keeps its own default.
        """
        return self._uniform(self.pin_width, (1.0,) * self._tails(defaults))


__all__ = ["LondonLayout"]
