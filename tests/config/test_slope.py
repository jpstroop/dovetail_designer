from pydantic import TypeAdapter
from pytest import approx
from pytest import mark
from pytest import raises

from dovetail_designer.config.slope import Slope


@mark.parametrize(("text", "run"), [("1:7", 7.0), (" 1 : 8 ", 8.0), ("1:6.5", 6.5), ("1:3", 3.0)])
def test_parse(text: str, run: float) -> None:
    slope = Slope.parse(text)
    assert slope == run
    assert type(slope) is Slope


def test_parse_rejects_non_strings() -> None:
    with raises(ValueError, match="ratio string"):
        Slope.parse(7)


@mark.parametrize("text", ["7", "2:7", "1:", "1:-7", "14deg"])
def test_parse_rejects_malformed(text: str) -> None:
    with raises(ValueError, match="must look like"):
        Slope.parse(text)


@mark.parametrize("text", ["1:0", "1:" + "9" * 400])
def test_parse_rejects_zero_or_infinite_run(text: str) -> None:
    with raises(ValueError, match="greater than zero"):
        Slope.parse(text)


def test_validation_parses_text_and_passes_slopes_through() -> None:
    adapter = TypeAdapter(Slope)
    assert adapter.validate_python("1:6") == 6.0
    assert adapter.validate_python(Slope(5.0)) == 5.0


def test_angle_degrees() -> None:
    assert Slope(1.0).angle_degrees == approx(45.0)
    assert Slope(7.0).angle_degrees == approx(8.130102)


def test_inset() -> None:
    assert Slope(7.0).inset(14.0) == approx(2.0)


def test_str() -> None:
    assert str(Slope(7.0)) == "1:7"
    assert str(Slope(6.5)) == "1:6.5"
