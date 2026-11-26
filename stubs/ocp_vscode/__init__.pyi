"""Type stub for the untyped ``ocp_vscode`` package, limited to what Dovetail Designer calls."""

from enum import Enum

class Camera(Enum):
    RESET = "reset"
    CENTER = "center"
    KEEP = "keep"
    ISO = "iso"
    TOP = "top"
    BOTTOM = "bottom"
    LEFT = "left"
    RIGHT = "right"
    BACK = "rear"
    FRONT = "front"

def show(
    *cad_objs: object,
    names: list[str] | None = ...,
    port: int | None = ...,
    progress: str | None = ...,
    reset_camera: Camera | None = ...,
) -> None: ...
def status(port: int | None = ..., debug: bool = ...) -> dict[str, object]: ...
