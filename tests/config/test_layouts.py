from pytest import approx
from pytest import mark
from pytest import raises

from dovetail_designer.config.layouts import TAIL_SPACING
from dovetail_designer.config.layouts import CustomLayout
from dovetail_designer.config.layouts import EvenLayout
from dovetail_designer.config.layouts import GraduatedLayout
from dovetail_designer.config.layouts import LayoutDefaults
from dovetail_designer.config.layouts import LondonLayout
from dovetail_designer.config.layouts import RandomLayout
from dovetail_designer.config.layouts import SpacedLayout
from dovetail_designer.config.length import UNITS_CONTEXT
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import Units
from dovetail_designer.errors import DovetailError
from tests.factories import DEFAULTS


@mark.parametrize(
    ("span", "tails"),
    [(0.5 * TAIL_SPACING, 1), (TAIL_SPACING * 1.4, 1), (TAIL_SPACING * 4, 4), (508.0, 13)],
)
def test_about_one_tail_per_spacing(span: float, tails: int) -> None:
    assert LayoutDefaults.of(span, Length(19.05), Units.INCH).tails == tails


def test_pin_width_is_half_the_pin_board() -> None:
    defaults = LayoutDefaults.of(100.0, Length(19.05), Units.MILLIMETER)
    assert defaults.pin_width == 9.525
    assert defaults.units is Units.MILLIMETER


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


def test_even_plan() -> None:
    plan = EvenLayout(tails=3, pin_width=Length(10.0)).plan(DEFAULTS)
    assert plan.pin_widths == (5.0, 10.0, 10.0, 5.0)
    assert plan.tail_weights == (1.0, 1.0, 1.0)


def test_even_single_tail_has_only_end_pins() -> None:
    assert EvenLayout(tails=1, pin_width=Length(10.0)).plan(DEFAULTS).pin_widths == (5.0, 5.0)


def test_even_rejects_zero_pin_width() -> None:
    with raises(ValueError, match=r"(?s)pin_width.*must be greater than zero"):
        EvenLayout(tails=3, pin_width=Length(0.0))


def test_even_tails_and_pin_width_default_from_the_joint() -> None:
    plan = EvenLayout().plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 8.0, 8.0, 8.0, 8.0, 4.0)
    assert plan.tail_weights == (1.0,) * 5


def test_graduated_tails_grow_toward_the_bottom() -> None:
    plan = GraduatedLayout(tails=3, pin_width=Length(10.0), ratio=2.0).plan(DEFAULTS)
    assert plan.tail_weights == approx((4.0, 2.0, 1.0))
    assert plan.pin_widths == (5.0, 10.0, 10.0, 5.0)


def test_graduated_default_ratio() -> None:
    assert GraduatedLayout(tails=2, pin_width=Length(10.0)).plan(DEFAULTS).tail_weights == approx(
        (1.25, 1.0)
    )


def test_graduated_rejects_non_positive_ratio() -> None:
    with raises(ValueError, match=r"(?s)ratio.*greater than 0"):
        GraduatedLayout(tails=2, pin_width=Length(10.0), ratio=0.0)


def test_graduated_checks_pin_width() -> None:
    with raises(ValueError, match=r"(?s)pin_width.*must be greater than zero"):
        GraduatedLayout(tails=2, pin_width=Length(0.0))


def test_graduated_tails_and_pin_width_default_from_the_joint() -> None:
    plan = GraduatedLayout().plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 8.0, 8.0, 8.0, 8.0, 4.0)
    assert plan.tail_weights == approx(tuple(1.25**power for power in (4, 3, 2, 1, 0)))


def test_london_pins_default_to_a_quarter_inch_with_full_end_pins() -> None:
    plan = LondonLayout(tails=3).plan(DEFAULTS)
    assert plan.pin_widths == (6.35, 6.35, 6.35, 6.35)
    assert plan.tail_weights == (1.0, 1.0, 1.0)


def test_london_given_pin_width_and_default_tails() -> None:
    plan = LondonLayout(pin_width=Length(4.0)).plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 4.0, 4.0, 4.0, 4.0, 4.0)
    assert len(plan.tail_weights) == 5


def test_london_rejects_zero_pin_width() -> None:
    with raises(ValueError, match=r"(?s)pin_width.*must be greater than zero"):
        LondonLayout(pin_width=Length(0.0))


def test_london_chisel_fields_are_gone() -> None:
    with raises(ValueError, match=r"(?s)chisel_width.*Extra inputs are not permitted"):
        LondonLayout.model_validate({"chisel_width": 3}, context={UNITS_CONTEXT: Units.MILLIMETER})


def _layout(seed: int, variation: float = 0.5) -> RandomLayout:
    return RandomLayout(
        tails=4,
        seed=seed,
        pin_width_min=Length(6.0),
        pin_width_max=Length(12.0),
        variation=variation,
    )


def test_random_same_seed_same_plan() -> None:
    assert _layout(7).plan(DEFAULTS) == _layout(7).plan(DEFAULTS)
    assert _layout(7).plan(DEFAULTS) != _layout(8).plan(DEFAULTS)


def test_random_values_stay_in_range() -> None:
    plan = _layout(3, variation=0.25).plan(DEFAULTS)
    assert plan.pin_widths[0] == plan.pin_widths[-1] == 4.5
    assert all(6.0 <= width <= 12.0 for width in plan.pin_widths[1:-1])
    assert all(0.75 <= weight <= 1.25 for weight in plan.tail_weights)
    assert len(plan.tail_weights) == 4


def test_random_rejects_zero_minimum() -> None:
    with raises(ValueError, match=r"(?s)pin_width_min.*must be greater than zero"):
        RandomLayout(tails=2, seed=1, pin_width_min=Length(0.0), pin_width_max=Length(1.0))


def test_random_rejects_inverted_range() -> None:
    with raises(ValueError, match="pin_width_max must not be less than pin_width_min"):
        RandomLayout(tails=2, seed=1, pin_width_min=Length(5.0), pin_width_max=Length(4.0))


def test_random_rejects_variation_out_of_range() -> None:
    with raises(ValueError, match=r"(?s)variation.*less than 1"):
        _layout(1, variation=1.0)


def test_random_seed_range_and_tails_default_from_the_joint() -> None:
    layout = RandomLayout()
    assert layout.seed == 1
    plan = layout.plan(DEFAULTS)
    assert plan == RandomLayout(seed=1).plan(DEFAULTS)
    assert len(plan.tail_weights) == 5
    assert plan.pin_widths[0] == plan.pin_widths[-1] == 4.0
    assert all(4.0 <= width <= 12.0 for width in plan.pin_widths[1:-1])


def test_random_one_given_end_of_the_range_keeps_the_other_default() -> None:
    plan = RandomLayout(pin_width_max=Length(6.0)).plan(DEFAULTS)
    assert all(4.0 <= width <= 6.0 for width in plan.pin_widths[1:-1])
    low_only = RandomLayout(pin_width_min=Length(10.0)).plan(DEFAULTS)
    assert all(10.0 <= width <= 12.0 for width in low_only.pin_widths[1:-1])


def test_random_given_end_beyond_the_default_other_end_is_reported() -> None:
    with raises(DovetailError, match=r"upside down .*\(20 mm to 12 mm\)"):
        RandomLayout(pin_width_min=Length(20.0)).plan(DEFAULTS)


def _pins(*widths: float) -> tuple[Length, ...]:
    return tuple(Length(width) for width in widths)


def test_custom_equal_tails_by_default() -> None:
    plan = CustomLayout(pin_widths=_pins(4.0, 8.0, 4.0)).plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 8.0, 4.0)
    assert plan.tail_weights == (1.0, 1.0)


def test_custom_explicit_weights() -> None:
    plan = CustomLayout(pin_widths=_pins(4.0, 8.0, 4.0), tail_weights=(2.0, 1.0)).plan(DEFAULTS)
    assert plan.tail_weights == (2.0, 1.0)


def test_custom_rejects_fewer_than_two_pins() -> None:
    with raises(ValueError, match="at least 2 items"):
        CustomLayout(pin_widths=_pins(4.0))


def test_custom_rejects_zero_pin() -> None:
    with raises(ValueError, match=r"(?s)pin_widths.1.*must be greater than zero"):
        CustomLayout(pin_widths=_pins(4.0, 0.0))


def test_custom_rejects_wrong_weight_count() -> None:
    with raises(ValueError, match="one fewer entry"):
        CustomLayout(pin_widths=_pins(4.0, 4.0), tail_weights=(1.0, 1.0))


def test_custom_rejects_non_positive_weight() -> None:
    with raises(ValueError, match=r"(?s)tail_weights.1.*greater than 0"):
        CustomLayout(pin_widths=_pins(4.0, 4.0, 4.0), tail_weights=(1.0, 0.0))
