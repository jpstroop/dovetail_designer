from typing import Annotated
from typing import Literal
from typing import Self

from pydantic import Field
from pydantic import model_validator

from dovetail_designer.config.base import ConfigModel
from dovetail_designer.config.length import PositiveLength


class ThroughJoint(ConfigModel):
    """Through dovetail: tails and pins both show on the outside faces."""

    type: Literal["through"] = "through"


class HalfBlindJoint(ConfigModel):
    """Half-blind dovetail: the tails stop short of the pin board's outside face.

    Attributes:
        lap: Solid thickness left on the pin board in front of the tails; thinner than
            the pin board.
    """

    type: Literal["half_blind"] = "half_blind"
    lap: PositiveLength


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


type Joint = Annotated[ThroughJoint | HalfBlindJoint | MiteredJoint, Field(discriminator="type")]

__all__ = ["HalfBlindJoint", "Joint", "MiteredJoint", "ThroughJoint"]
