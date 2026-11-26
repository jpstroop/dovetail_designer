from pytest import approx

from dovetail_designer.config.design import Design
from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.geometry.joint_sections import JointSections
from tests.factories import INCH
from tests.factories import inches
from tests.factories import make_design


def _sections(design: Design) -> JointSections:
    frame, layout = JointFrame.layout(design)
    return JointSections.of(design, frame, layout)


def _flat(points: tuple[tuple[float, float], ...]) -> list[float]:
    return [value for point in points for value in point]


def test_through_has_a_section_per_pin_and_tail() -> None:
    sections = _sections(make_design())
    assert len(sections.pins) == 5
    assert len(sections.tails) == 4
    assert sections.miters == ()
    assert _flat(sections.pins[0])[:2] == approx([0.75 * INCH, 0.0])
    assert sections.pins[0][3] == (0.0, 0.0)


def test_half_blind_adds_the_lap_as_pin_board_material() -> None:
    sections = _sections(make_design(joint=HalfBlindJoint(lap=inches(0.25))))
    lap, width = 0.25 * INCH, 6 * INCH
    assert len(sections.pins) == 6
    assert _flat(sections.pins[-1]) == approx([0.0, 0.0, lap, 0.0, lap, width, 0.0, width])
    assert all(min(y for y, _ in tail) == approx(lap) for tail in sections.tails)


def test_proud_tails_reach_past_the_pin_board() -> None:
    sections = _sections(make_design(proud=0.0625))
    assert all(min(y for y, _ in tail) == approx(-0.0625 * INCH) for tail in sections.tails)


def test_miters_list_the_mitered_bands() -> None:
    joint = MiteredJoint(top=inches(0.5), bottom=inches(0.25))
    sections = _sections(make_design(joint=joint))
    assert _flat(sections.miters) == approx([0.0, 0.25 * INCH, 5.5 * INCH, 6 * INCH])
