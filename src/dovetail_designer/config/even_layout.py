from typing import Literal

from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.spaced_layout import SpacedLayout
from dovetail_designer.spacing.layout_plan import LayoutPlan


class EvenLayout(SpacedLayout):
    """Equal tails separated by equal pins.

    Attributes:
        pin_width: Width of each interior pin at the baseline; leave it out for half the
            pin board's thickness.
    """

    type: Literal["even"] = "even"
    pin_width: PositiveLength | None = None

    def plan(self, defaults: LayoutDefaults) -> LayoutPlan:
        """Return equal pins and equal tail weights, filling gaps from ``defaults``."""
        pin_width = self._pin_width(self.pin_width, defaults)
        return self._uniform(pin_width, (1.0,) * self._tails(defaults))


__all__ = ["EvenLayout"]
