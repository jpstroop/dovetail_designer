from pytest import approx

from dovetail_designer.geometry.corner_builder import build_corner
from dovetail_designer.geometry.joint_frame import JointFrame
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
