from typing import Literal

from dovetail_designer.config.config_model import ConfigModel
from dovetail_designer.config.length import PositiveLength


class HalfBlindJoint(ConfigModel):
    """Half-blind dovetail: the tails stop short of the pin board's outside face.

    Attributes:
        lap: Solid thickness left on the pin board in front of the tails; thinner than
            the pin board.
    """

    type: Literal["half_blind"] = "half_blind"
    lap: PositiveLength


__all__ = ["HalfBlindJoint"]
