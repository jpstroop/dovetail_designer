from collections.abc import Sequence
from typing import Literal

from pydantic import Field

from dovetail_designer.config.config_model import ConfigModel
from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.spacing.layout_plan import LayoutPlan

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


__all__ = ["EndPins", "SpacedLayout"]
