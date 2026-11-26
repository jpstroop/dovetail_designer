from pytest import raises

from dovetail_designer.config.length import UNITS_CONTEXT
from dovetail_designer.config.length import Length
from dovetail_designer.config.london_layout import LondonLayout
from dovetail_designer.config.units import Units
from tests.factories import DEFAULTS


def test_pins_default_to_a_quarter_inch_with_full_end_pins() -> None:
    plan = LondonLayout(tails=3).plan(DEFAULTS)
    assert plan.pin_widths == (6.35, 6.35, 6.35, 6.35)
    assert plan.tail_weights == (1.0, 1.0, 1.0)


def test_given_pin_width_and_default_tails() -> None:
    plan = LondonLayout(pin_width=Length(4.0)).plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 4.0, 4.0, 4.0, 4.0, 4.0)
    assert len(plan.tail_weights) == 5


def test_rejects_zero_pin_width() -> None:
    with raises(ValueError, match=r"(?s)pin_width.*must be greater than zero"):
        LondonLayout(pin_width=Length(0.0))


def test_chisel_fields_are_gone() -> None:
    with raises(ValueError, match=r"(?s)chisel_width.*Extra inputs are not permitted"):
        LondonLayout.model_validate({"chisel_width": 3}, context={UNITS_CONTEXT: Units.MILLIMETER})
