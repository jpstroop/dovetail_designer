from pytest import raises

from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.length import Length
from tests.factories import DEFAULTS


def test_plan() -> None:
    plan = EvenLayout(tails=3, pin_width=Length(10.0)).plan(DEFAULTS)
    assert plan.pin_widths == (5.0, 10.0, 10.0, 5.0)
    assert plan.tail_weights == (1.0, 1.0, 1.0)


def test_single_tail_has_only_end_pins() -> None:
    assert EvenLayout(tails=1, pin_width=Length(10.0)).plan(DEFAULTS).pin_widths == (5.0, 5.0)


def test_rejects_zero_pin_width() -> None:
    with raises(ValueError, match=r"(?s)pin_width.*must be greater than zero"):
        EvenLayout(tails=3, pin_width=Length(0.0))


def test_tails_and_pin_width_default_from_the_joint() -> None:
    plan = EvenLayout().plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 8.0, 8.0, 8.0, 8.0, 4.0)
    assert plan.tail_weights == (1.0,) * 5
