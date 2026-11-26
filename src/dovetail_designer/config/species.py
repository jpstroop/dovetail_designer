from re import Pattern
from re import compile

SPECIES: dict[str, str] = {
    "ash": "#d9c7a0",
    "beech": "#e0b88a",
    "cherry": "#a5533a",
    "mahogany": "#7c3a26",
    "maple": "#ead7b0",
    "oak": "#c19a62",
    "padauk": "#b8432a",
    "pine": "#e8cf96",
    "purpleheart": "#6d2f5c",
    "walnut": "#5a3b26",
    "wenge": "#3b2a20",
}
_HEX: Pattern[str] = compile(r"#[0-9a-fA-F]{6}")


def species_color(name: str) -> str:
    """Return the hex color used to draw a wood species.

    Args:
        name: A species name from ``SPECIES`` (any case) or a ``#rrggbb`` color.

    Returns:
        A ``#rrggbb`` color.

    Raises:
        ValueError: If the name is neither a known species nor a hex color.
    """
    if _HEX.fullmatch(name):
        return name.lower()
    color = SPECIES.get(name.lower())
    if color is None:
        known = ", ".join(sorted(SPECIES))
        raise ValueError(f"unknown species {name!r}; use one of {known} or a #rrggbb color")
    return color


__all__ = ["SPECIES", "species_color"]
