from dataclasses import dataclass
from inspect import cleandoc
from re import Pattern
from re import compile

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


__all__ = ["AttributeDocs"]
