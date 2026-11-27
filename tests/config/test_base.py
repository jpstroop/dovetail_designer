from re import compile
from re import search

from dovetail_designer.config.base import AttributeDocs
from dovetail_designer.config.base import ConfigModel
from dovetail_designer.config.base import JsonDict
from dovetail_designer.config.base import _describe
from dovetail_designer.config.base import json_pattern


def test_named_groups_become_plain_and_the_pattern_is_anchored() -> None:
    pattern = json_pattern(compile(r"(?P<whole>\d+)/(?P<den>\d+)"))
    assert pattern == r"^(?:\d+)/(?:\d+)$"
    assert search(pattern, "3/4")
    assert not search(pattern, "x3/4")


_DOC = """Equal tails separated by ``equal`` pins.

    Second paragraph,
    wrapped.

    Attributes:
        tails: Number of tails.
        pin_width: Width of each pin,
            at the ``baseline``.

    Raises:
        ValueError: Never documented as a field.
    """


def test_reads_summary_and_attributes() -> None:
    docs = AttributeDocs.of(_DOC)
    assert docs.summary == "Equal tails separated by `equal` pins.\n\nSecond paragraph, wrapped."
    assert docs.attributes == {
        "tails": "Number of tails.",
        "pin_width": "Width of each pin, at the `baseline`.",
    }


def test_docstring_without_attributes() -> None:
    assert AttributeDocs.of("Just a summary.") == AttributeDocs("Just a summary.", {})


def test_missing_docstring() -> None:
    assert AttributeDocs.of(None) == AttributeDocs("", {})


def test_stray_continuation_before_any_attribute_ends_the_section() -> None:
    assert AttributeDocs.of("Summary.\n\nAttributes:\n        orphan line\n").attributes == {}


class _Base(ConfigModel):
    """A base.

    Attributes:
        size: Inherited description.
    """

    size: int = 1


class _Child(_Base):
    """A child.

    Attributes:
        label: Own description.
    """

    label: str = ""
    undocumented: bool = False


class _Bare(ConfigModel):
    count: int = 0


def test_fields_take_descriptions_from_own_and_base_docstrings() -> None:
    schema = _Child.model_json_schema()
    assert schema["description"] == "A child."
    properties = schema["properties"]
    assert properties["size"]["description"] == "Inherited description."
    assert properties["label"]["description"] == "Own description."
    assert "description" not in properties["undocumented"]


def test_models_without_docstrings_get_no_description() -> None:
    schema = _Bare.model_json_schema()
    assert "description" not in schema
    assert "description" not in schema["properties"]["count"]


def test_schemas_without_properties_are_left_alone() -> None:
    schema: JsonDict = {"type": "object"}
    _describe(schema, _Bare)
    assert schema == {"type": "object"}
