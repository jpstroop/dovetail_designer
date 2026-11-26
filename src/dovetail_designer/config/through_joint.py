from typing import Literal

from dovetail_designer.config.config_model import ConfigModel


class ThroughJoint(ConfigModel):
    """Through dovetail: tails and pins both show on the outside faces."""

    type: Literal["through"] = "through"


__all__ = ["ThroughJoint"]
