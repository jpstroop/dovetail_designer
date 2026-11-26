from pytest import raises

from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.length import Length


def test_valid_lap() -> None:
    assert HalfBlindJoint(lap=Length(4.0)).lap == 4.0


def test_rejects_zero_lap() -> None:
    with raises(ValueError, match=r"(?s)lap.*must be greater than zero"):
        HalfBlindJoint(lap=Length(0.0))
