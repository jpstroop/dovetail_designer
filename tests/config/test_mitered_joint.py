from pytest import raises

from dovetail_designer.config.length import Length
from dovetail_designer.config.mitered_joint import MiteredJoint


def test_either_or_both_edges() -> None:
    assert MiteredJoint(top=Length(6.0)).bottom is None
    assert MiteredJoint(bottom=Length(6.0)).top is None
    both = MiteredJoint(top=Length(6.0), bottom=Length(9.0))
    assert (both.top, both.bottom) == (6.0, 9.0)


def test_requires_an_edge() -> None:
    with raises(ValueError, match="needs a top miter, a bottom miter or both"):
        MiteredJoint()


def test_rejects_zero_top() -> None:
    with raises(ValueError, match=r"(?s)top.*must be greater than zero"):
        MiteredJoint(top=Length(0.0))


def test_rejects_zero_bottom() -> None:
    with raises(ValueError, match=r"(?s)bottom.*must be greater than zero"):
        MiteredJoint(bottom=Length(0.0))
