from pytest import approx

from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.geometry.joint_frame import JointFrame
from tests.factories import INCH
from tests.factories import inches
from tests.factories import make_design


def test_through() -> None:
    frame = JointFrame.of(make_design(proud=0.0625))
    assert frame == JointFrame(0.0, 0.0, 6 * INCH, 0.0625 * INCH, 0.0625 * INCH, 0.0)


def test_half_blind_hides_tails_behind_the_lap() -> None:
    design = make_design(joint=HalfBlindJoint(lap=inches(0.25)), proud=0.0625)
    lap = 0.25 * INCH
    assert JointFrame.of(design) == JointFrame(lap, 0.0, 6 * INCH, 0.0, 0.0625 * INCH, lap)


def test_mitered_both_edges() -> None:
    frame = JointFrame.of(make_design(joint=MiteredJoint(top=inches(1.0), bottom=inches(0.5))))
    assert (frame.span_start, frame.span_end) == approx((0.5 * INCH, 5 * INCH))


def test_mitered_top_only() -> None:
    frame = JointFrame.of(make_design(joint=MiteredJoint(top=inches(1.0))))
    assert (frame.span_start, frame.span_end) == approx((0.0, 5 * INCH))


def test_mitered_bottom_only() -> None:
    frame = JointFrame.of(make_design(joint=MiteredJoint(bottom=inches(1.0))))
    assert (frame.span_start, frame.span_end) == approx((INCH, 6 * INCH))


def test_layout_uses_depth_behind_the_lap() -> None:
    design = make_design(joint=HalfBlindJoint(lap=inches(0.25)))
    frame, layout = JointFrame.layout(design)
    assert frame.tail_start == approx(0.25 * INCH)
    assert layout.inset == approx(0.5 * INCH / 7)
    assert len(layout.pins) == 5


def test_default_tails_count_only_the_dovetailed_width() -> None:
    plain = make_design(layout=EvenLayout())
    mitered = make_design(
        layout=EvenLayout(), joint=MiteredJoint(top=inches(1.5), bottom=inches(1.5))
    )
    assert len(JointFrame.layout(plain)[1].tails) == 4
    assert len(JointFrame.layout(mitered)[1].tails) == 2
    assert JointFrame.layout(plain)[1].pins[1].width == approx(0.375 * INCH)
