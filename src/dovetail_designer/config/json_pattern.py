from re import Pattern
from re import compile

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


__all__ = ["json_pattern"]
