from json import loads
from pathlib import Path
from re import search

from jsonschema import Draft202012Validator
from pytest import mark

from dovetail_designer.config.schema import SCHEMA_DIALECT
from dovetail_designer.config.schema import config_schema
from dovetail_designer.config.slope import Slope
from tests.factories import make_design

_ROOT = Path(__file__).parents[2]
_SCHEMA = loads(config_schema())


def test_committed_schema_is_current() -> None:
    committed = (_ROOT / "schema" / "dovetail-designer.schema.json").read_text()
    assert committed == config_schema(), (
        "regenerate it: pdm run dd schema --out schema/dovetail-designer.schema.json"
    )


def test_schema_header_and_descriptions() -> None:
    assert _SCHEMA["$schema"] == SCHEMA_DIALECT
    assert _SCHEMA["title"] == "Dovetail Designer config"
    assert "$schema" in _SCHEMA["properties"]
    assert _SCHEMA["properties"]["slope"]["default"] == "1:7"
    assert "stand proud" in _SCHEMA["properties"]["proud"]["description"]


@mark.parametrize(
    "text", ["3/4", "1-1/2", "1 1/2", "0.75", "19mm", '3/8"', "3/4in", "13/16", "1 13/16"]
)
def test_length_pattern_accepts_length_text(text: str) -> None:
    (number, string) = _SCHEMA["properties"]["proud"]["anyOf"]
    assert number == {"type": "number", "minimum": 0}
    assert search(string["pattern"], text)


@mark.parametrize("text", ["three", "3/4 ft", "-1", "1.5 1/2", "1 2"])
def test_length_pattern_rejects_other_text(text: str) -> None:
    string = _SCHEMA["properties"]["proud"]["anyOf"][1]
    assert not search(string["pattern"], text)


def test_slope_pattern() -> None:
    pattern = _SCHEMA["properties"]["slope"]["pattern"]
    assert search(pattern, "1:6.5")
    assert not search(pattern, "7")


def test_slope_serializes_as_a_ratio() -> None:
    assert (
        make_design().model_copy(update={"slope": Slope(8.0)}).model_dump(mode="json")["slope"]
        == "1:8"
    )


_VALIDATOR = Draft202012Validator(_SCHEMA)
_EXAMPLES = sorted((_ROOT / "examples").glob("*.json"))


def test_schema_is_valid_json_schema() -> None:
    Draft202012Validator.check_schema(_SCHEMA)


@mark.parametrize("example", _EXAMPLES, ids=lambda path: path.name)
def test_examples_match_the_schema(example: Path) -> None:
    errors = [error.message for error in _VALIDATOR.iter_errors(loads(example.read_text()))]
    assert errors == []


def test_width_alone_matches_the_schema() -> None:
    assert _VALIDATOR.is_valid({"width": "6", "layout": {"type": "graduated"}})


def test_a_full_design_written_out_matches_the_schema() -> None:
    design = make_design().model_copy(update={"slope": Slope(6.5)})
    assert _VALIDATOR.is_valid(design.model_dump(mode="json", by_alias=True))


@mark.parametrize(
    "config",
    [
        {},
        {"width": "wide"},
        {"width": "6", "slope": "7"},
        {"width": "6", "color": "red"},
        {"width": "6", "joint": {"type": "dado"}},
        {"width": "6", "joint": {"type": "half_blind"}},
        {"width": "6", "layout": {"type": "graduated", "pin_widths": ["1/2", "1/2"]}},
        {"width": "6", "layout": {"type": "even", "tails": 0}},
        {"width": "6", "render": {"exports": ["dwg"]}},
        {"width": "6", "layout": {"type": "london", "chisel_width": "1/4"}},
    ],
)
def test_schema_rejects_mistakes(config: dict[str, object]) -> None:
    assert not _VALIDATOR.is_valid(config)
