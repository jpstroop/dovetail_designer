from typing import Annotated

from pydantic import Field

from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.config.through_joint import ThroughJoint

type Joint = Annotated[ThroughJoint | HalfBlindJoint | MiteredJoint, Field(discriminator="type")]

__all__ = ["Joint"]
