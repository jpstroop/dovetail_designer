from dataclasses import dataclass
from inspect import cleandoc
from re import Pattern
from re import compile

from pydantic import BaseModel
from pydantic import ConfigDict
from pydantic import JsonValue

type JsonDict = dict[str, JsonValue]


_NAMED_GROUP: Pattern[str] = compile(r"\(\?P<\w+>")


def json_pattern(pattern: Pattern[str]) -> str:
    """Turn a full-match Python regex into a JSON Schema ``pattern``.

    Named groups become plain groups, since Python and JSON Schema spell them differently,
    and the pattern is anchored because JSON Schema patterns match anywhere in the text.

    Args:
        pattern: A regex used with ``fullmatch``.

    Returns:
        The equivalent JSON Schema pattern.
    """
    return f"^{_NAMED_GROUP.sub('(?:', pattern.pattern)}$"


_SECTION = "Attributes:"
_ENTRY: Pattern[str] = compile(r"    (?P<name>\w+): (?P<text>.*)")
_CONTINUATION = "        "


def _plain(text: str) -> str:
    return text.replace("``", "`")


@dataclass(frozen=True, slots=True)
class AttributeDocs:
    """The parts of a Google-style class docstring that describe a config to its users.

    Attributes:
        summary: The text before the ``Attributes:`` section, paragraphs kept apart.
        attributes: Each documented attribute's description, joined onto one line.
    """

    summary: str
    attributes: dict[str, str]

    @staticmethod
    def of(doc: str | None) -> AttributeDocs:
        """Read a class docstring.

        Args:
            doc: The docstring, or ``None`` for a class without one.

        Returns:
            Its summary and attribute descriptions, with reST double backticks made single.
        """
        lines = cleandoc(doc or "").splitlines()
        end = lines.index(_SECTION) if _SECTION in lines else len(lines)
        paragraphs = "\n".join(lines[:end]).split("\n\n")
        summary = "\n\n".join(" ".join(part.split()) for part in paragraphs if part.strip())
        attributes: dict[str, str] = {}
        name = ""
        for line in lines[end + 1 :]:
            entry = _ENTRY.fullmatch(line)
            if entry is not None:
                name = entry["name"]
                attributes[name] = entry["text"]
            elif line.startswith(_CONTINUATION) and name:
                attributes[name] = f"{attributes[name]} {line.strip()}"
            else:
                break
        return AttributeDocs(
            _plain(summary), {key: _plain(text) for key, text in attributes.items()}
        )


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


__all__ = ["AttributeDocs", "ConfigModel", "JsonDict", "json_pattern"]
