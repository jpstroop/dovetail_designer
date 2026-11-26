from pytest import approx
from pytest import raises

from dovetail_designer.config.graduated_layout import GraduatedLayout
from dovetail_designer.config.length import Length
from tests.factories import DEFAULTS


def test_tails_grow_toward_the_bottom() -> None:
    plan = GraduatedLayout(tails=3, pin_width=Length(10.0), ratio=2.0).plan(DEFAULTS)
    assert plan.tail_weights == approx((4.0, 2.0, 1.0))
    assert plan.pin_widths == (5.0, 10.0, 10.0, 5.0)


def test_default_ratio() -> None:
    assert GraduatedLayout(tails=2, pin_width=Length(10.0)).plan(DEFAULTS).tail_weights == approx(
        (1.25, 1.0)
    )


def test_rejects_non_positive_ratio() -> None:
    with raises(ValueError, match=r"(?s)ratio.*greater than 0"):
        GraduatedLayout(tails=2, pin_width=Length(10.0), ratio=0.0)


def test_checks_pin_width() -> None:
    with raises(ValueError, match=r"(?s)pin_width.*must be greater than zero"):
        GraduatedLayout(tails=2, pin_width=Length(0.0))


def test_tails_and_pin_width_default_from_the_joint() -> None:
    plan = GraduatedLayout().plan(DEFAULTS)
    assert plan.pin_widths == (4.0, 8.0, 8.0, 8.0, 8.0, 4.0)
    assert plan.tail_weights == approx(tuple(1.25**power for power in (4, 3, 2, 1, 0)))
