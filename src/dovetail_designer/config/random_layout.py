from random import Random
from typing import Literal
from typing import Self

from pydantic import Field
from pydantic import model_validator

from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.spaced_layout import SpacedLayout
from dovetail_designer.errors import DovetailError
from dovetail_designer.spacing.layout_plan import LayoutPlan

_LOW_RATIO = 0.5
_HIGH_RATIO = 1.5


class RandomLayout(SpacedLayout):
    """Seeded random pin widths and tail sizes; the same seed always gives the same joint.

    Attributes:
        seed: Random seed; 1 if left out. Change it to get a different joint.
        pin_width_min: Narrowest interior pin at the baseline; leave it out for a quarter
            of the pin board's thickness.
        pin_width_max: Widest interior pin at the baseline; leave it out for three
            quarters of the pin board's thickness.
        variation: How much tail widths vary, from 0 up to (not including) 1: each tail's
            weight is drawn from ``1 - variation`` to ``1 + variation``.
    """

    type: Literal["random"] = "random"
    seed: int = 1
    pin_width_min: PositiveLength | None = None
    pin_width_max: PositiveLength | None = None
    variation: float = Field(default=0.5, ge=0, lt=1)

    @model_validator(mode="after")
    def _ordered_range(self) -> Self:
        low, high = self.pin_width_min, self.pin_width_max
        if low is not None and high is not None and high < low:
            raise ValueError("pin_width_max must not be less than pin_width_min")
        return self

    def plan(self, defaults: LayoutDefaults) -> LayoutPlan:
        """Return seeded random interior pins and tail weights.

        End pins follow ``end_pins`` using the midpoint of the pin width range. Gaps in the
        config are filled from ``defaults``.

        Raises:
            DovetailError: If a given end of the pin width range is on the wrong side of a
                defaulted one.
        """
        center = defaults.pin_width
        low = Length(center * _LOW_RATIO) if self.pin_width_min is None else self.pin_width_min
        high = Length(center * _HIGH_RATIO) if self.pin_width_max is None else self.pin_width_max
        if high < low:
            raise DovetailError(
                f"the random pin width range is upside down once defaults fill it in "
                f"({low.format(defaults.units)} to {high.format(defaults.units)}); "
                "give both pin_width_min and pin_width_max"
            )
        tails = self._tails(defaults)
        rng = Random(self.seed)
        interior = tuple(rng.uniform(low, high) for _ in range(tails - 1))
        weights = tuple(rng.uniform(1 - self.variation, 1 + self.variation) for _ in range(tails))
        return LayoutPlan(pin_widths=self._pins(interior, (low + high) / 2), tail_weights=weights)


__all__ = ["RandomLayout"]
