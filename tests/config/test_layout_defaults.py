from pytest import mark

from dovetail_designer.config.layout_defaults import TAIL_SPACING
from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import Length
from dovetail_designer.config.units import Units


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
