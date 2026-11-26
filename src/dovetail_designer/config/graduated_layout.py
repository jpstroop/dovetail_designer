from typing import Literal

from pydantic import Field

from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.spaced_layout import SpacedLayout
from dovetail_designer.spacing.layout_plan import LayoutPlan


class GraduatedLayout(SpacedLayout):
    """Equal pins with tails that grow by a constant ratio toward the bottom edge.

    Attributes:
        pin_width: Width of each interior pin at the baseline; leave it out for half the
            pin board's thickness.
        ratio: Each tail's width relative to the tail above it; below 1 reverses the grading.
    """

    type: Literal["graduated"] = "graduated"
    pin_width: PositiveLength | None = None
    ratio: float = Field(default=1.25, gt=0)

    def plan(self, defaults: LayoutDefaults) -> LayoutPlan:
        """Return equal pins and graded tail weights, largest at the bottom.

        Gaps in the config are filled from ``defaults``.
        """
        tails = self._tails(defaults)
        weights = tuple(self.ratio ** (tails - 1 - index) for index in range(tails))
        return self._uniform(self._pin_width(self.pin_width, defaults), weights)


__all__ = ["GraduatedLayout"]
