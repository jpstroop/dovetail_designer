from pytest import approx
from pytest import raises

from dovetail_designer.config.length import Units
from dovetail_designer.errors import DovetailError
from dovetail_designer.spacing.pin_layout import MIN_GAP
from dovetail_designer.spacing.pin_layout import LayoutPlan
from dovetail_designer.spacing.pin_layout import Pin
from dovetail_designer.spacing.pin_layout import PinLayout


def test_width() -> None:
    assert Pin(2.0, 7.0).width == 5.0


def test_sloped_sides_move_inward() -> None:
    assert Pin(10.0, 20.0).edges_at(2.0) == (12.0, 18.0)


def test_straight_sides_stay_put() -> None:
    assert Pin(0.0, 10.0, straight_low=True).edges_at(2.0) == (0.0, 8.0)
    assert Pin(0.0, 10.0, straight_high=True).edges_at(2.0) == (2.0, 10.0)


def test_tails_share_the_remaining_width_by_weight() -> None:
    plan = LayoutPlan(pin_widths=(5.0, 10.0, 5.0), tail_weights=(1.0, 3.0))
    layout = PinLayout.resolve(plan, 10.0, 110.0, 2.0, 2.0, Units.MILLIMETER)
    assert layout.pins == (
        Pin(10.0, 15.0, straight_low=True),
        Pin(35.0, 45.0),
        Pin(105.0, 110.0, straight_high=True),
    )
    assert [edge for tail in layout.tails for edge in tail] == approx([15.0, 35.0, 45.0, 105.0])
    assert layout.inset == 2.0


def test_rejects_pins_that_fill_the_span() -> None:
    plan = LayoutPlan(pin_widths=(60.0, 40.0), tail_weights=(1.0,))
    with raises(DovetailError, match=r'pins add up to ~3 15/16" .* in ~3 15/16"'):
        PinLayout.resolve(plan, 0.0, 100.0, 1.0, 1.0, Units.INCH)


def test_rejects_pins_that_leave_less_than_a_sixteenth_between_tails() -> None:
    plan = LayoutPlan(pin_widths=(5.0, 7.0, 5.0), tail_weights=(1.0, 1.0))
    message = (
        r"pin 2 is 7 mm at the baseline, which leaves 1 mm between the tails at the end "
        r"of the tail board; make it at least 7.6 mm at the baseline to leave 1.6 mm"
    )
    with raises(DovetailError, match=message):
        PinLayout.resolve(plan, 0.0, 100.0, 3.0, 3.0, Units.MILLIMETER)


def test_the_gap_is_measured_at_the_end_of_proud_tails() -> None:
    plan = LayoutPlan(pin_widths=(8.0, 8.0, 8.0), tail_weights=(1.0, 1.0))
    layout = PinLayout.resolve(plan, 0.0, 100.0, 3.0, 3.0, Units.MILLIMETER)
    assert layout.inset == 3.0
    with raises(DovetailError, match=r"pin 2 is 8 mm .* leaves 0 mm between the tails"):
        PinLayout.resolve(plan, 0.0, 100.0, 3.0, 4.5, Units.MILLIMETER)


def test_exactly_a_sixteenth_is_enough() -> None:
    gap = MIN_GAP + 6.0
    plan = LayoutPlan(pin_widths=(5.0, gap, 5.0), tail_weights=(1.0, 1.0))
    assert len(PinLayout.resolve(plan, 0.0, 100.0, 3.0, 3.0, Units.MILLIMETER).pins) == 3


def test_end_pins_have_one_sloped_side() -> None:
    plan = LayoutPlan(pin_widths=(4.0, 10.0), tail_weights=(1.0,))
    with raises(DovetailError, match=r'pin 1 is ~5/32" .* leaves ~3/64" .* at least 3/16" at'):
        PinLayout.resolve(plan, 0.0, 100.0, 3.0, 3.0, Units.INCH)
