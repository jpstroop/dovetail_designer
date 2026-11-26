from pytest import approx
from pytest import raises

from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.config.render_options import RenderOptions
from dovetail_designer.config.units import Units
from tests.factories import INCH
from tests.factories import inches
from tests.factories import make_design


def test_defaults() -> None:
    design = make_design()
    assert design.units is Units.INCH
    assert design.slope == 7.0


def test_rejects_zero_width() -> None:
    with raises(ValueError, match=r"(?s)width.*must be greater than zero"):
        make_design(width=0.0)


def test_accepts_lap_thinner_than_pin_board() -> None:
    assert make_design(joint=HalfBlindJoint(lap=inches(0.25))).joint == HalfBlindJoint(
        lap=inches(0.25)
    )


def test_rejects_lap_as_thick_as_pin_board() -> None:
    with raises(ValueError, match=r'lap \(3/4"\) must be thinner than the pin board \(3/4"\)'):
        make_design(joint=HalfBlindJoint(lap=inches(0.75)))


def test_accepts_miters_that_leave_room() -> None:
    joint = MiteredJoint(top=inches(1.0), bottom=inches(1.0))
    assert make_design(joint=joint).joint == joint


def test_rejects_miters_covering_the_width() -> None:
    with raises(ValueError, match="miters leave no width"):
        make_design(joint=MiteredJoint(top=inches(6.0)))
    with raises(ValueError, match="miters leave no width"):
        make_design(joint=MiteredJoint(bottom=inches(6.0)))


def test_explode_gap_defaults_to_quarter_width() -> None:
    assert make_design().explode_gap == approx(1.5 * INCH)


def test_explicit_explode_gap() -> None:
    design = make_design(render=RenderOptions(explode_gap=inches(2.0)))
    assert design.explode_gap == approx(2.0 * INCH)


def test_chamfer_must_be_less_than_the_proud() -> None:
    with raises(ValueError, match=r'chamfer \(1/8"\) must be less than the proud \(1/8"\)'):
        make_design(proud=0.125, chamfer=0.125)


def test_chamfer_needs_proud() -> None:
    with raises(ValueError, match="chamfer needs proud"):
        make_design(chamfer=1 / 16)


def test_no_chamfer_and_no_proud_is_fine() -> None:
    assert make_design(chamfer=0.0).chamfer == 0.0
