from pytest import approx
from pytest import raises

from dovetail_designer.config.design import Board
from dovetail_designer.config.design import ExportFormat
from dovetail_designer.config.design import RenderOptions
from dovetail_designer.config.design import View
from dovetail_designer.config.joints import HalfBlindJoint
from dovetail_designer.config.joints import MiteredJoint
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import Units
from tests.factories import INCH
from tests.factories import inches
from tests.factories import make_design


def test_board_valid_board() -> None:
    board = Board(thickness=Length(12.0), species="cherry")
    assert board.thickness == 12.0
    assert Board(thickness=Length(12.0)).species is None


def test_board_rejects_zero_thickness() -> None:
    with raises(ValueError, match=r"(?s)thickness.*must be greater than zero"):
        Board(thickness=Length(0.0))


def test_board_rejects_unknown_species() -> None:
    with raises(ValueError, match="unknown species"):
        Board(thickness=Length(12.0), species="unobtanium")


def test_board_thickness_defaults_to_three_quarters() -> None:
    assert Board().thickness == approx(19.05)


def test_render_options_defaults() -> None:
    options = RenderOptions()
    assert options.views == (View.ASSEMBLED, View.EXPLODED)
    assert options.exports == (ExportFormat.STEP, ExportFormat.SVG)
    assert options.explode_gap is None


def test_render_options_rejects_no_views() -> None:
    with raises(ValueError, match="at least 1 item"):
        RenderOptions(views=())


def test_render_options_rejects_zero_gap() -> None:
    with raises(ValueError, match=r"(?s)explode_gap.*must be greater than zero"):
        RenderOptions(explode_gap=Length(0.0))


def test_render_options_stl_is_not_an_export() -> None:
    with raises(ValueError, match=r"(?s)exports\.0.*'step' or 'svg'"):
        RenderOptions.model_validate({"exports": ["stl"]})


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
