from pytest import approx
from pytest import raises

from dovetail_designer.config.design import Design
from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.length import Length
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.geometry.proud_chamfer import proud_chamfer
from tests.factories import INCH
from tests.factories import inches
from tests.factories import make_design

_WIDE = EvenLayout(pin_width=inches(0.5), end_pins="full")
_NARROW = EvenLayout(pin_width=inches(0.375))
_LAP = HalfBlindJoint(lap=inches(0.1875))


def _chamfer(design: Design) -> Length:
    frame, layout = JointFrame.layout(design)
    return proud_chamfer(design, frame, layout)


def test_nothing_proud_means_no_chamfer() -> None:
    assert _chamfer(make_design()) == 0.0


def test_default_is_half_the_proud_when_it_fits() -> None:
    assert _chamfer(make_design(proud=0.25, layout=_WIDE)) == approx(INCH / 8)
    assert _chamfer(make_design(proud=0.1875, layout=_WIDE)) == approx(3 * INCH / 32)


def test_default_shrinks_for_narrow_proud_ends() -> None:
    assert _chamfer(make_design(proud=0.125, layout=_NARROW)) == approx(INCH / 32)


def test_default_stays_inside_a_shallow_proud() -> None:
    assert _chamfer(make_design(proud=1 / 32, layout=_WIDE)) == approx(INCH / 64)


def test_half_blind_pins_are_measured_where_they_meet_the_lap() -> None:
    design = make_design(joint=_LAP, proud=0.125, layout=_NARROW)
    assert _chamfer(design) == approx(3 * INCH / 64)


def test_a_given_chamfer_that_fits_is_used() -> None:
    design = make_design(proud=0.125, layout=_WIDE, chamfer=3 / 32)
    assert _chamfer(design) == approx(3 * INCH / 32)


def test_a_given_chamfer_too_big_for_a_narrow_end_names_it() -> None:
    message = r'a 1/16" chamfer doesn\'t fit the proud end of pin \d, .*; use at most 1/32"'
    with raises(DovetailError, match=message):
        _chamfer(make_design(proud=0.125, layout=_NARROW, chamfer=1 / 16))


def test_a_given_chamfer_too_deep_for_the_proud() -> None:
    design = make_design(proud=1 / 16, layout=_WIDE, chamfer=15 / 256)
    with raises(DovetailError, match=r"doesn't fit inside the proud; use at most 3/64\""):
        _chamfer(design)


def test_proud_tails_are_measured_too() -> None:
    design = make_design(proud=0.125, layout=_WIDE, tail_thickness=0.0625, chamfer=1 / 32)
    with raises(DovetailError, match=r"proud end of the tail board"):
        _chamfer(design)


def test_layout_checks_the_chamfer() -> None:
    with raises(DovetailError, match="doesn't fit the proud end"):
        JointFrame.layout(make_design(proud=0.125, layout=_NARROW, chamfer=1 / 16))
