from collections.abc import Sequence
from dataclasses import dataclass
from random import Random
from typing import Annotated
from typing import Literal
from typing import Self

from pydantic import Field
from pydantic import model_validator

from dovetail_designer.config.base import ConfigModel
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.length import Units
from dovetail_designer.errors import DovetailError
from dovetail_designer.spacing.pin_layout import LayoutPlan

TAIL_SPACING = Length(1.5 * Units.INCH.millimeters)
PIN_WIDTH_RATIO = 0.5


@dataclass(frozen=True, slots=True)
class LayoutDefaults:
    """Sizes a layout falls back on when its config leaves them out.

    Attributes:
        tails: Number of tails: one per ``TAIL_SPACING`` of dovetailed width, at least one.
        pin_width: Interior pin width at the baseline: ``PIN_WIDTH_RATIO`` of the pin
            board's thickness.
        units: The config's units, for messages about these sizes.
    """

    tails: int
    pin_width: Length
    units: Units

    @staticmethod
    def of(span: float, pin_board_thickness: Length, units: Units) -> LayoutDefaults:
        """Work out the defaults for a joint.

        Args:
            span: Width across which pins and tails are laid out, in millimeters, after
                any miters.
            pin_board_thickness: The pin board's thickness.
            units: The config's units.

        Returns:
            The defaults.
        """
        return LayoutDefaults(
            tails=max(1, round(span / TAIL_SPACING)),
            pin_width=Length(pin_board_thickness * PIN_WIDTH_RATIO),
            units=units,
        )


type EndPins = Literal["half", "full"]


class SpacedLayout(ConfigModel):
    """Shared fields for layouts defined by a tail count and end-pin rule.

    Attributes:
        tails: Number of tails; leave it out for about one per 1 1/2" of dovetailed width.
        end_pins: ``"half"`` makes each end pin half a full pin; ``"full"`` makes it a full pin.
        end_pin_width: Explicit end pin width at the baseline, overriding ``end_pins``.
    """

    tails: int | None = Field(default=None, ge=1)
    end_pins: EndPins = "half"
    end_pin_width: PositiveLength | None = None

    def _pins(self, interior: Sequence[float], full_width: float) -> tuple[float, ...]:
        if self.end_pin_width is not None:
            end = float(self.end_pin_width)
        else:
            end = full_width / 2 if self.end_pins == "half" else full_width
        return (end, *interior, end)

    def _tails(self, defaults: LayoutDefaults) -> int:
        return defaults.tails if self.tails is None else self.tails

    @staticmethod
    def _pin_width(pin_width: Length | None, defaults: LayoutDefaults) -> Length:
        return defaults.pin_width if pin_width is None else pin_width

    def _uniform(self, pin_width: float, tail_weights: tuple[float, ...]) -> LayoutPlan:
        return LayoutPlan(
            pin_widths=self._pins((pin_width,) * (len(tail_weights) - 1), pin_width),
            tail_weights=tail_weights,
        )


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


class CustomLayout(ConfigModel):
    """Explicit pin widths with tails sharing the remaining space by weight.

    Attributes:
        pin_widths: Baseline width of every pin, bottom to top, end pins included; at
            least two.
        tail_weights: Relative width of each tail, bottom to top, one fewer than the pins;
            leave it out for equal tails.
    """

    type: Literal["custom"] = "custom"
    pin_widths: tuple[PositiveLength, ...] = Field(min_length=2)
    tail_weights: tuple[Annotated[float, Field(gt=0)], ...] | None = None

    @model_validator(mode="after")
    def _one_weight_per_tail(self) -> Self:
        if self.tail_weights is not None and len(self.tail_weights) != len(self.pin_widths) - 1:
            raise ValueError("tail_weights needs exactly one fewer entry than pin_widths")
        return self

    def plan(self, defaults: LayoutDefaults) -> LayoutPlan:
        """Return the given pins and tail weights; a custom layout needs no defaults."""
        weights = self.tail_weights
        if weights is None:
            weights = (1.0,) * (len(self.pin_widths) - 1)
        return LayoutPlan(pin_widths=tuple(self.pin_widths), tail_weights=weights)


type Layout = Annotated[
    EvenLayout | GraduatedLayout | LondonLayout | RandomLayout | CustomLayout,
    Field(discriminator="type"),
]

__all__ = [
    "PIN_WIDTH_RATIO",
    "TAIL_SPACING",
    "CustomLayout",
    "EndPins",
    "EvenLayout",
    "GraduatedLayout",
    "Layout",
    "LayoutDefaults",
    "LondonLayout",
    "RandomLayout",
    "SpacedLayout",
]
