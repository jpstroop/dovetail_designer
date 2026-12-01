from pytest import approx

from dovetail_designer.config.design import Design
from dovetail_designer.config.joints import HalfBlindJoint
from dovetail_designer.config.joints import MiteredJoint
from dovetail_designer.config.species import SPECIES
from dovetail_designer.drawing.dimension_plan import Dimension
from dovetail_designer.drawing.dimension_plan import DimensionPlan
from dovetail_designer.drawing.layout_view import DIMENSIONS_LABEL
from dovetail_designer.drawing.layout_view import REACH_RATIO
from dovetail_designer.drawing.layout_view import LayoutView
from dovetail_designer.drawing.layout_view import _reading_down
from dovetail_designer.geometry.joint_frame import JointFrame
from tests.factories import INCH
from tests.factories import inches
from tests.factories import make_design


def _view(design: Design) -> LayoutView:
    frame, layout = JointFrame.layout(design)
    return LayoutView.of(design, frame, layout)


def test_faces_cover_the_tail_board_face() -> None:
    view = _view(make_design())
    width, baseline = 6 * INCH, 0.75 * INCH
    area = sum(face.area for face in (*view.tails, *view.pins))
    assert area == approx((baseline + REACH_RATIO * width) * width)
    assert len(view.tails) == 5
    assert len(view.pins) == 5


def test_half_blind_lap_and_miters_are_drawn() -> None:
    assert len(_view(make_design(joint=HalfBlindJoint(lap=inches(0.25)))).pins) == 6
    mitered = _view(make_design(joint=MiteredJoint(top=inches(0.5), bottom=inches(0.5))))
    assert len(mitered.tails) == 1 + 2 + 4


def test_colors_and_dimensions() -> None:
    view = _view(make_design(species="cherry"))
    assert view.tail_color == view.pin_color == SPECIES["cherry"]
    assert view.dimensions.label == DIMENSIONS_LABEL
    frame, layout = JointFrame.layout(make_design())
    plan = DimensionPlan.of(make_design(), frame, layout)
    drawn = len(plan.dimensions) + len(plan.notes) + 2 * len(plan.ordinates)
    assert len(view.dimensions.children) == drawn
    bounds = view.dimensions.bounding_box()
    assert approx(0.0, abs=1e-6) == bounds.max.Z - bounds.min.Z


def test_vertical_dimensions_are_drawn_downwards_on_the_same_side() -> None:
    upward = Dimension((1.0, 0.0), (1.0, 5.0), 2.0, "5")
    first, second, offset = _reading_down(upward)
    assert (tuple(first), tuple(second), offset) == ((1.0, 5.0, 0.0), (1.0, 0.0, 0.0), -2.0)
    downward = Dimension((1.0, 5.0), (1.0, 0.0), 2.0, "5")
    assert _reading_down(downward)[2] == 2.0
    across = Dimension((0.0, 3.0), (4.0, 3.0), -1.0, "4")
    first, second, offset = _reading_down(across)
    assert (tuple(first), tuple(second), offset) == ((0.0, 3.0, 0.0), (4.0, 3.0, 0.0), -1.0)
