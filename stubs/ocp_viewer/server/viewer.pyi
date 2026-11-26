"""Type stub for ``ocp_viewer.server.viewer``: one running viewer's state."""

from collections.abc import Callable

from ocp_viewer.server import Socket

class Viewer:
    status: dict[str, object]
    browser: Socket | None
    no_browser: Callable[[], None]
