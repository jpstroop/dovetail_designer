from collections import Counter
from itertools import pairwise

from pytest import approx

from dovetail_designer.config.design import Design
from dovetail_designer.config.joints import HalfBlindJoint
from dovetail_designer.config.layouts import LondonLayout
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import Units
from dovetail_designer.drawing.dimension_plan import FONT_RATIO
from dovetail_designer.drawing.dimension_plan import Dimension
from dovetail_designer.drawing.dimension_plan import DimensionPlan
from dovetail_designer.drawing.dimension_plan import Note
from dovetail_designer.drawing.dimension_plan import _spread
from dovetail_designer.geometry.joint_frame import JointFrame
from tests.factories import INCH
from tests.factories import inches
from tests.factories import make_design

_SLOPE_NOTE = "slope 1:7 (8.1\N{DEGREE SIGN})"
_ROUNDING_NOTE = '~ marks sizes rounded to the nearest 1/64"'
_CHAMFER_NOTE = "proud ends chamfered"


def _plan(design: Design) -> DimensionPlan:
    frame, layout = JointFrame.layout(design)
    return DimensionPlan.of(design, frame, layout)


def _beside(plan: DimensionPlan) -> list[Note]:
    general = (_SLOPE_NOTE, _ROUNDING_NOTE)
    return [
        note
        for note in plan.notes
        if note.text not in general and not note.text.startswith(_CHAMFER_NOTE)
    ]


def _texts(plan: DimensionPlan) -> Counter[str]:
    shown = [dimension.label for dimension in plan.dimensions if dimension.label]
    return Counter(shown + [note.text for note in _beside(plan)])


def _at_u(plan: DimensionPlan, u: float) -> list[Dimension]:
    return [item for item in plan.dimensions[:-1] if item.start[0] == approx(u)]


def test_every_width_is_dimensioned_once() -> None:
    plan = _plan(make_design())
    assert plan.font_size == approx(6 * INCH * FONT_RATIO)
    assert _texts(plan) == Counter(
        {
            '1"': 4,
            '1/2"': 3,
            '1/4"': 2,
            '~1 7/32"': 4,
            '~9/32"': 3,
            '~9/64"': 2,
            '3/4"': 1,
            '6"': 1,
        }
    )
    assert [note.text for note in plan.notes[-2:]] == [_SLOPE_NOTE, _ROUNDING_NOTE]


def test_chains_sit_outside_the_drawing() -> None:
    plan = _plan(make_design(joint=HalfBlindJoint(lap=inches(0.25))))
    baseline = _at_u(plan, -0.75 * INCH)
    assert len(baseline) == 9 + 1
    assert all(item.offset < 0 for item in baseline if item.start[1] != item.end[1])
    end = [item for item in _at_u(plan, -0.25 * INCH) if item.start[0] == item.end[0]]
    assert len(end) == 9
    assert all(item.offset > 0.25 * INCH for item in end)
    top = [item for item in plan.dimensions if item.start[1] == approx(6 * INCH)]
    assert len(top) == 2
    assert all(item.offset < 0 for item in top)


def _cramped() -> DimensionPlan:
    layout = LondonLayout(tails=4, pin_width=inches(0.25), end_pin_width=inches(0.375))
    design = make_design(
        width=4.5,
        tail_thickness=0.375,
        pin_thickness=0.875,
        layout=layout,
        joint=HalfBlindJoint(lap=inches(0.25)),
    )
    return _plan(design)


def test_cramped_labels_move_beside_a_second_column() -> None:
    plan = _cramped()
    unlabeled = [item for item in plan.dimensions if not item.label]
    beside = _beside(plan)
    assert len(unlabeled) == len(beside)
    assert {note.anchor for note in beside} == {"start", "end", "middle"}
    assert Counter(note.text for note in beside if note.anchor == "start")['~5/64"'] == 3
    overall = plan.dimensions[-1]
    assert overall.label == '4 1/2"'
    assert overall.offset > max(item.offset for item in _at_u(plan, -0.25 * INCH))


def test_running_distances_measure_each_inner_edge_from_the_top() -> None:
    design = make_design()
    frame, layout = JointFrame.layout(design)
    plan = DimensionPlan.of(design, frame, layout)
    width = 6 * INCH
    left = [item for item in plan.ordinates if item.note.anchor == "end"]
    right = [item for item in plan.ordinates if item.note.anchor == "start"]
    baseline_edges = sorted(edge for pin in layout.pins for edge in (pin.low, pin.high))[1:-1]
    assert [item.leader[0][1] for item in left] == approx(baseline_edges)
    assert [item.note.text for item in left] == [
        Length(width - edge).format(Units.INCH) for edge in baseline_edges
    ]
    assert len(right) == len(baseline_edges)
    assert all(item.leader[0][0] < -0.75 * INCH and item.note.position[0] < 0 for item in left)
    assert all(item.note.position[0] > item.leader[0][0] > 0 for item in right)
    reach = max(item.note.position[0] for item in right)
    assert plan.dimensions[-1].offset > reach


def test_crowded_running_distances_spread_apart_with_bent_leaders() -> None:
    plan = _cramped()
    right = [item for item in plan.ordinates if item.note.anchor == "start"]
    heights = [item.note.position[1] for item in right]
    gaps = [high - low for low, high in pairwise(heights)]
    assert min(gaps) >= plan.font_size * 1.3 - 1e-6
    bent = [item for item in right if item.leader[0][1] != approx(item.leader[-1][1])]
    assert bent
    assert all(item.leader[-1][1] == approx(item.note.position[1]) for item in right)


def test_spread_keeps_free_labels_and_centers_crowded_ones() -> None:
    assert _spread((0.0, 5.0), 1.0) == approx([0.0, 5.0])
    assert _spread((0.0, 0.5, 1.0, 5.0), 1.0) == approx([-0.5, 0.5, 1.5, 5.0])


def test_proud_tails_add_a_top_dimension() -> None:
    plan = _plan(make_design(proud=0.03125))
    top = [item for item in plan.dimensions if item.start[1] == approx(6 * INCH)]
    assert len(top) == 2
    assert '1/32"' in [note.text for note in _beside(plan)]


def test_millimeter_drawings_skip_the_rounding_note() -> None:
    plan = _plan(make_design(units=Units.MILLIMETER))
    assert plan.notes[-1].text == _SLOPE_NOTE
    assert _ROUNDING_NOTE not in [note.text for note in plan.notes]
    assert plan.dimensions[-1].label == "152.4 mm"


def test_chamfered_proud_ends_get_a_note() -> None:
    notes = [note.text for note in _plan(make_design(proud=0.125)).notes]
    assert f'{_CHAMFER_NOTE} 1/16"' in notes
    plain = [note.text for note in _plan(make_design(proud=0.125, chamfer=0.0)).notes]
    assert not any(text.startswith(_CHAMFER_NOTE) for text in plain)
