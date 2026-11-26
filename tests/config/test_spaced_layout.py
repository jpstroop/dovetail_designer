from pytest import raises

from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.length import Length
from dovetail_designer.config.spaced_layout import SpacedLayout


def test_half_end_pins() -> None:
    assert SpacedLayout(tails=2)._pins((10.0,), 10.0) == (5.0, 10.0, 5.0)


def test_full_end_pins() -> None:
    assert SpacedLayout(tails=2, end_pins="full")._pins((10.0,), 10.0) == (10.0, 10.0, 10.0)


def test_explicit_end_pin_width_wins() -> None:
    layout = SpacedLayout(tails=2, end_pins="full", end_pin_width=Length(3.0))
    assert layout._pins((10.0,), 10.0) == (3.0, 10.0, 3.0)


def test_uniform_plan() -> None:
    plan = SpacedLayout(tails=3)._uniform(8.0, (1.0, 2.0, 3.0))
    assert plan.pin_widths == (4.0, 8.0, 8.0, 4.0)
    assert plan.tail_weights == (1.0, 2.0, 3.0)


def test_rejects_no_tails() -> None:
    with raises(ValueError, match=r"(?s)tails.*greater than or equal to 1"):
        EvenLayout(tails=0, pin_width=Length(10.0))


def test_rejects_zero_end_pin_width() -> None:
    with raises(ValueError, match=r"(?s)end_pin_width.*must be greater than zero"):
        SpacedLayout(tails=1, end_pin_width=Length(0.0))
