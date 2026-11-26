from dovetail_designer.config.config_model import ConfigModel
from dovetail_designer.config.config_model import _describe
from dovetail_designer.config.json_dict import JsonDict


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
