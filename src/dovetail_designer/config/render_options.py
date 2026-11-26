from pydantic import Field

from dovetail_designer.config.config_model import ConfigModel
from dovetail_designer.config.export_format import ExportFormat
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.view import View


class RenderOptions(ConfigModel):
    """What to render and which files to write.

    Attributes:
        views: Board placements to render.
        explode_gap: Distance the tail board is pulled away in the exploded view;
            leave it out for a quarter of the joint width.
        exports: File formats to write.
    """

    views: tuple[View, ...] = Field(default=(View.ASSEMBLED, View.EXPLODED), min_length=1)
    explode_gap: PositiveLength | None = None
    exports: tuple[ExportFormat, ...] = (ExportFormat.STEP, ExportFormat.SVG)


__all__ = ["RenderOptions"]
