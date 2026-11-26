from typing import Literal
from typing import Self

from pydantic import model_validator

from dovetail_designer.config.config_model import ConfigModel
from dovetail_designer.config.length import PositiveLength


class MiteredJoint(ConfigModel):
    """Through dovetail whose top and/or bottom edge is a miter instead of a half pin.

    Attributes:
        top: Width of the miter at the top edge; leave it out for no miter there.
        bottom: Width of the miter at the bottom edge; leave it out for no miter there.
    """

    type: Literal["mitered"] = "mitered"
    top: PositiveLength | None = None
    bottom: PositiveLength | None = None

    @model_validator(mode="after")
    def _has_a_miter(self) -> Self:
        if self.top is None and self.bottom is None:
            raise ValueError("mitered joint needs a top miter, a bottom miter or both")
        return self


__all__ = ["MiteredJoint"]
