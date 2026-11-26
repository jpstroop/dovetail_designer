from pytest import raises

from dovetail_designer.config.length import Length
from dovetail_designer.config.random_layout import RandomLayout
from dovetail_designer.errors import DovetailError
from tests.factories import DEFAULTS


def _layout(seed: int, variation: float = 0.5) -> RandomLayout:
    return RandomLayout(
        tails=4,
        seed=seed,
        pin_width_min=Length(6.0),
        pin_width_max=Length(12.0),
        variation=variation,
    )


def test_same_seed_same_plan() -> None:
    assert _layout(7).plan(DEFAULTS) == _layout(7).plan(DEFAULTS)
    assert _layout(7).plan(DEFAULTS) != _layout(8).plan(DEFAULTS)


def test_values_stay_in_range() -> None:
    plan = _layout(3, variation=0.25).plan(DEFAULTS)
    assert plan.pin_widths[0] == plan.pin_widths[-1] == 4.5
    assert all(6.0 <= width <= 12.0 for width in plan.pin_widths[1:-1])
    assert all(0.75 <= weight <= 1.25 for weight in plan.tail_weights)
    assert len(plan.tail_weights) == 4


def test_rejects_zero_minimum() -> None:
    with raises(ValueError, match=r"(?s)pin_width_min.*must be greater than zero"):
        RandomLayout(tails=2, seed=1, pin_width_min=Length(0.0), pin_width_max=Length(1.0))


def test_rejects_inverted_range() -> None:
    with raises(ValueError, match="pin_width_max must not be less than pin_width_min"):
        RandomLayout(tails=2, seed=1, pin_width_min=Length(5.0), pin_width_max=Length(4.0))


def test_rejects_variation_out_of_range() -> None:
    with raises(ValueError, match=r"(?s)variation.*less than 1"):
        _layout(1, variation=1.0)


def test_seed_range_and_tails_default_from_the_joint() -> None:
    layout = RandomLayout()
    assert layout.seed == 1
    plan = layout.plan(DEFAULTS)
    assert plan == RandomLayout(seed=1).plan(DEFAULTS)
    assert len(plan.tail_weights) == 5
    assert plan.pin_widths[0] == plan.pin_widths[-1] == 4.0
    assert all(4.0 <= width <= 12.0 for width in plan.pin_widths[1:-1])


def test_one_given_end_of_the_range_keeps_the_other_default() -> None:
    plan = RandomLayout(pin_width_max=Length(6.0)).plan(DEFAULTS)
    assert all(4.0 <= width <= 6.0 for width in plan.pin_widths[1:-1])
    low_only = RandomLayout(pin_width_min=Length(10.0)).plan(DEFAULTS)
    assert all(10.0 <= width <= 12.0 for width in low_only.pin_widths[1:-1])


def test_given_end_beyond_the_default_other_end_is_reported() -> None:
    with raises(DovetailError, match=r"upside down .*\(20\.0 mm to 12\.0 mm\)"):
        RandomLayout(pin_width_min=Length(20.0)).plan(DEFAULTS)
