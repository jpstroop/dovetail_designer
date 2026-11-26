from enum import StrEnum


class ExportFormat(StrEnum):
    """File formats a render can write."""

    STEP = "step"
    STL = "stl"
    SVG = "svg"


__all__ = ["ExportFormat"]
