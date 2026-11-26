from pytest import raises

from dovetail_designer.config.custom_layout import CustomLayout
from dovetail_designer.config.length import Length
from tests.factories import DEFAULTS


def _pins(*widths: float) -> tuple[Length, ...]:
    return tuple(Length(width) for width in widths)


def test_equal_tails_by_default() -> None:
    plan = CustomLayout(pin_widths=_pins(4.0, 8.0, 4.0)).plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 8.0, 4.0)
    assert plan.tail_weights == (1.0, 1.0)


def test_explicit_weights() -> None:
    plan = CustomLayout(pin_widths=_pins(4.0, 8.0, 4.0), tail_weights=(2.0, 1.0)).plan(DEFAULTS)
    assert plan.tail_weights == (2.0, 1.0)


def test_rejects_fewer_than_two_pins() -> None:
    with raises(ValueError, match="at least 2 items"):
        CustomLayout(pin_widths=_pins(4.0))


def test_rejects_zero_pin() -> None:
    with raises(ValueError, match=r"(?s)pin_widths.1.*must be greater than zero"):
        CustomLayout(pin_widths=_pins(4.0, 0.0))


def test_rejects_wrong_weight_count() -> None:
    with raises(ValueError, match="one fewer entry"):
        CustomLayout(pin_widths=_pins(4.0, 4.0), tail_weights=(1.0, 1.0))


def test_rejects_non_positive_weight() -> None:
    with raises(ValueError, match=r"(?s)tail_weights.1.*greater than 0"):
        CustomLayout(pin_widths=_pins(4.0, 4.0, 4.0), tail_weights=(1.0, 0.0))
