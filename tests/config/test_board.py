from pytest import approx
from pytest import raises

from dovetail_designer.config.board import Board
from dovetail_designer.config.length import Length


def test_valid_board() -> None:
    board = Board(thickness=Length(12.0), species="cherry")
    assert board.thickness == 12.0
    assert Board(thickness=Length(12.0)).species is None


def test_rejects_zero_thickness() -> None:
    with raises(ValueError, match=r"(?s)thickness.*must be greater than zero"):
        Board(thickness=Length(0.0))


def test_rejects_unknown_species() -> None:
    with raises(ValueError, match="unknown species"):
        Board(thickness=Length(12.0), species="unobtanium")


def test_thickness_defaults_to_three_quarters() -> None:
    assert Board().thickness == approx(19.05)
