from enum import StrEnum


class Units(StrEnum):
    """Unit system used for every length written in a config file."""

    INCH = "in"
    MILLIMETER = "mm"

    @property
    def millimeters(self) -> float:
        """Number of millimeters in one of this unit."""
        return 25.4 if self is Units.INCH else 1.0


__all__ = ["Units"]
