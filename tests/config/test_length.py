from math import inf

from pydantic import TypeAdapter
from pydantic import ValidationError
from pytest import approx
from pytest import mark
from pytest import raises

from dovetail_designer.config.length import UNITS_CONTEXT
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.length import Units


def test_millimeters_per_unit() -> None:
    assert Units.INCH.millimeters == 25.4
    assert Units.MILLIMETER.millimeters == 1.0


def test_values_match_config_text() -> None:
    assert Units("in") is Units.INCH
    assert Units("mm") is Units.MILLIMETER


@mark.parametrize(
    ("value", "units", "expected"),
    [
        (2, Units.INCH, 50.8),
        (0.75, Units.INCH, 19.05),
        (19, Units.MILLIMETER, 19.0),
        ("3/4", Units.INCH, 19.05),
        ("1-1/2", Units.INCH, 38.1),
        ("1 1/2", Units.INCH, 38.1),
        (" 0.75 ", Units.INCH, 19.05),
        ('3/8"', Units.MILLIMETER, 9.525),
        ("1/2in", Units.MILLIMETER, 12.7),
        ("19mm", Units.INCH, 19.0),
        ("0", Units.INCH, 0.0),
        ("13/16", Units.INCH, 20.6375),
        ("15/64", Units.INCH, 5.953125),
        ("1 13/16", Units.INCH, 46.0375),
        ("1-13/16", Units.INCH, 46.0375),
    ],
)
def test_parse_reads_numbers_and_text(value: object, units: Units, expected: float) -> None:
    assert Length.parse(value, units) == approx(expected)


def test_parse_returns_a_length() -> None:
    assert type(Length.parse(1, Units.INCH)) is Length


@mark.parametrize("value", [True, None, [1]])
def test_parse_rejects_non_lengths(value: object) -> None:
    with raises(ValueError, match="expected"):
        Length.parse(value, Units.INCH)


@mark.parametrize("value", ["", "abc", "1-", "3/", "1.5/2", "-1", "1 2", "1.5 1/2", "113/"])
def test_parse_rejects_malformed_text(value: str) -> None:
    with raises(ValueError, match="cannot read"):
        Length.parse(value, Units.INCH)


def test_parse_rejects_zero_denominator() -> None:
    with raises(ValueError, match="zero denominator"):
        Length.parse("1/0", Units.INCH)


@mark.parametrize("value", [-1, inf])
def test_parse_rejects_negative_or_infinite(value: float) -> None:
    with raises(ValueError, match="finite, non-negative"):
        Length.parse(value, Units.MILLIMETER)


def test_validation_uses_context_units() -> None:
    adapter = TypeAdapter(Length)
    assert adapter.validate_python("3/4", context={UNITS_CONTEXT: Units.INCH}) == approx(19.05)


def test_validation_passes_lengths_through() -> None:
    assert TypeAdapter(Length).validate_python(Length(5.0)) == 5.0


def test_validation_needs_units() -> None:
    with raises(ValidationError, match="need the config's units"):
        TypeAdapter(Length).validate_python(3)


def test_positive_length() -> None:
    adapter = TypeAdapter(PositiveLength)
    assert adapter.validate_python(Length(1.0)) == 1.0
    with raises(ValidationError, match="must be greater than zero"):
        adapter.validate_python(Length(0.0))


@mark.parametrize(
    ("millimeters", "units", "expected"),
    [
        (12.7, Units.MILLIMETER, "12.7 mm"),
        (50.8, Units.INCH, '2"'),
        (19.05, Units.INCH, '3/4"'),
        (38.1, Units.INCH, '1 1/2"'),
        (1.0, Units.INCH, '~3/64"'),
        (0.0, Units.INCH, '0"'),
    ],
)
def test_format(millimeters: float, units: Units, expected: str) -> None:
    assert Length(millimeters).format(units) == expected


@mark.parametrize(
    ("millimeters", "text"), [(19.05, '3/4"'), (0.0, '0"'), (38.1, '1 1/2"'), (10.0, "10mm")]
)
def test_serializes_as_text_that_parses_back(millimeters: float, text: str) -> None:
    adapter = TypeAdapter(Length)
    assert adapter.dump_python(Length(millimeters), mode="json") == text
    assert Length.parse(text, Units.MILLIMETER) == approx(millimeters)


@mark.parametrize(
    ("millimeters", "units", "text"),
    [
        (4.5875, Units.INCH, '3/16"'),
        (4.3, Units.INCH, '11/64"'),
        (4.7625, Units.INCH, '3/16"'),
        (7.5875, Units.MILLIMETER, "7.6 mm"),
        (7.51, Units.MILLIMETER, "7.6 mm"),
        (7.5, Units.MILLIMETER, "7.5 mm"),
    ],
)
def test_rounded_up_never_falls_short(millimeters: float, units: Units, text: str) -> None:
    rounded = Length(millimeters).rounded_up(units)
    assert rounded >= millimeters - 1e-6
    assert rounded.format(units) == text


@mark.parametrize(
    ("millimeters", "units", "text"),
    [
        (2.14, Units.INCH, '5/64"'),
        (1.5875, Units.INCH, '1/16"'),
        (0.95, Units.MILLIMETER, "0.9 mm"),
    ],
)
def test_rounded_down_never_goes_over(millimeters: float, units: Units, text: str) -> None:
    rounded = Length(millimeters).rounded_down(units)
    assert rounded <= millimeters + 1e-6
    assert rounded.format(units) == text
