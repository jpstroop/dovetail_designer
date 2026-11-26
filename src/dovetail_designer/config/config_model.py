from pydantic import BaseModel
from pydantic import ConfigDict

from dovetail_designer.config.attribute_docs import AttributeDocs
from dovetail_designer.config.json_dict import JsonDict


def _describe(schema: JsonDict, model: type[BaseModel]) -> None:
    summary = AttributeDocs.of(model.__doc__).summary
    if summary:
        schema["description"] = summary
    descriptions: dict[str, str] = {}
    for base in reversed(model.__mro__):
        if issubclass(base, ConfigModel):
            descriptions.update(AttributeDocs.of(base.__dict__.get("__doc__")).attributes)
    properties = schema.get("properties")
    if not isinstance(properties, dict):
        return
    for name, field in model.model_fields.items():
        described = properties.get(field.alias or name)
        if isinstance(described, dict) and name in descriptions:
            described["description"] = descriptions[name]


class ConfigModel(BaseModel):
    """Base for config models: immutable and strict about unknown fields.

    Each model's JSON Schema takes its description, and its fields' descriptions, from
    the model's docstring and those of its config base classes.
    """

    model_config = ConfigDict(frozen=True, extra="forbid", json_schema_extra=_describe)


__all__ = ["ConfigModel"]
