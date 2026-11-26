from typing import Annotated
from typing import Literal
from typing import Self

from pydantic import Field
from pydantic import model_validator

from dovetail_designer.config.config_model import ConfigModel
from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.spacing.layout_plan import LayoutPlan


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


__all__ = ["CustomLayout"]
