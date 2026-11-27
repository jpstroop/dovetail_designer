from pytest import approx
from pytest import mark
from pytest import raises

from dovetail_designer.config.design import Design
from dovetail_designer.config.joints import HalfBlindJoint
from dovetail_designer.config.joints import Joint
from dovetail_designer.config.joints import MiteredJoint
from dovetail_designer.config.joints import ThroughJoint
from dovetail_designer.config.layouts import LondonLayout
from dovetail_designer.config.species import SPECIES
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.corner_builder import EXTENSION_RATIO
from dovetail_designer.geometry.corner_builder import BoardShape
from dovetail_designer.geometry.corner_builder import Corner
from dovetail_designer.geometry.corner_builder import _box
from dovetail_designer.geometry.corner_builder import _chamfer_ends
from dovetail_designer.geometry.corner_builder import build_corner
from dovetail_designer.geometry.joint_frame import JointFrame
from tests.factories import inches
from tests.factories import make_design


def test_exploded_moves_only_the_tail_board() -> None:
    design = make_design()
    frame, layout = JointFrame.layout(design)
    corner = build_corner(design, frame, layout)
    exploded = corner.exploded(10.0)
    assert approx(-10.0) == exploded.tail_board.bounding_box().min.X
    assert exploded.pin_board is corner.pin_board
    assert exploded.tail_board.label == "tail board"


def test_compound_holds_both_boards() -> None:
    design = make_design()
    frame, layout = JointFrame.layout(design)
    corner = build_corner(design, frame, layout)
    labels = [child.label for child in corner.compound().children]
    assert labels == ["tail board", "pin board"]
    assert corner.tail_board.parent is None


_JOINTS: list[Joint] = [
    ThroughJoint(),
    HalfBlindJoint(lap=inches(0.1875)),
    MiteredJoint(top=inches(0.5)),
    MiteredJoint(top=inches(0.5), bottom=inches(0.25)),
]


def _build(design: Design) -> Corner:
    frame, layout = JointFrame.layout(design)
    return build_corner(design, frame, layout)


def _common_volume(first: BoardShape, second: BoardShape) -> float:
    common = first.intersect(second)
    return 0.0 if common is None else sum(shape.volume for shape in common)


def _overlap(corner: Corner) -> float:
    return _common_volume(corner.tail_board, corner.pin_board)


@mark.parametrize("joint", _JOINTS)
def test_boards_fill_the_corner_without_overlapping(joint: Joint) -> None:
    design = make_design(joint=joint)
    corner = _build(design)
    tail, pin, width = design.tail_board.thickness, design.pin_board.thickness, design.width
    reach = EXTENSION_RATIO * width
    expected = (tail * pin + tail * reach + pin * reach) * width
    assert corner.tail_board.is_valid
    assert corner.pin_board.is_valid
    assert corner.tail_board.volume + corner.pin_board.volume == approx(expected)
    assert _overlap(corner) == approx(0.0, abs=1e-6)


@mark.parametrize(("joint", "tail_front"), [(ThroughJoint(), -0.0625), (_JOINTS[1], 0.1875)])
def test_proud_tails_and_pins(joint: Joint, tail_front: float) -> None:
    proud = inches(0.0625)
    corner = _build(make_design(joint=joint, proud=0.0625))
    assert approx(-proud) == corner.pin_board.bounding_box().min.X
    assert approx(inches(tail_front)) == corner.tail_board.bounding_box().min.Y
    assert _overlap(corner) == approx(0.0, abs=1e-6)


def test_miter_splits_the_edge_diagonally() -> None:
    design = make_design(joint=MiteredJoint(bottom=inches(0.5)))
    corner = _build(design)
    tail, pin = design.tail_board.thickness, design.pin_board.thickness
    band = _box((0.0, tail), (0.0, pin), (0.0, inches(0.5)))
    half = tail * pin * inches(0.5) / 2
    assert _common_volume(corner.pin_board, band) == approx(half)
    assert _common_volume(corner.tail_board, band) == approx(half)


def test_london_needle_pins() -> None:
    layout = LondonLayout(tails=4, pin_width=inches(0.1875), end_pins="full")
    design = make_design(joint=HalfBlindJoint(lap=inches(0.5)), layout=layout)
    assert _overlap(_build(design)) == approx(0.0, abs=1e-6)


def test_labels_and_default_colors() -> None:
    corner = _build(make_design())
    assert corner.tail_board.label == "tail board"
    assert corner.pin_board.label == "pin board"
    assert corner.tail_board.color is not None
    assert corner.pin_board.color is not None
    assert tuple(corner.tail_board.color) != tuple(corner.pin_board.color)


def test_species_color() -> None:
    corner = _build(make_design(species="cherry"))
    assert corner.tail_board.color is not None
    red = int(SPECIES["cherry"][1:3], 16) / 255
    assert next(iter(corner.tail_board.color)) == approx(red, abs=1e-3)


@mark.parametrize("joint", _JOINTS)
def test_proud_ends_are_chamfered(joint: Joint) -> None:
    plain = _build(make_design(joint=joint, proud=0.125, chamfer=0.0))
    chamfered = _build(make_design(joint=joint, proud=0.125))
    for before, after in (
        (plain.tail_board, chamfered.tail_board),
        (plain.pin_board, chamfered.pin_board),
    ):
        assert after.is_valid
        assert 0.0 <= before.volume - after.volume < inches(0.125) ** 2 * inches(12.0)
        assert approx(before.bounding_box().min.X) == after.bounding_box().min.X
    removed = plain.pin_board.volume - chamfered.pin_board.volume
    assert removed > 0.0
    assert _overlap(chamfered) == approx(0.0, abs=1e-6)


def test_a_chamfer_the_kernel_refuses_is_reported() -> None:
    box = _box((0.0, 10.0), (0.0, 10.0), (0.0, 10.0))
    with raises(DovetailError, match=r"couldn't cut a 6.00 mm chamfer on the test block's"):
        _chamfer_ends(box, 0, 0.0, 6.0, "test block")
