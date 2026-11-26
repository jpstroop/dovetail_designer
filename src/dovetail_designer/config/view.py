from enum import StrEnum


class View(StrEnum):
    """How the two boards are placed relative to each other."""

    ASSEMBLED = "assembled"
    EXPLODED = "exploded"


__all__ = ["View"]
