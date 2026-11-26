from enum import StrEnum


class ExportFormat(StrEnum):
    """File formats a render can write."""

    STEP = "step"
    SVG = "svg"


__all__ = ["ExportFormat"]
