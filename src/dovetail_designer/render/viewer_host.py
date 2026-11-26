from collections.abc import Callable
from collections.abc import Iterator
from dataclasses import dataclass
from typing import TYPE_CHECKING

from ocp_viewer import server as ocp_server
from ocp_viewer.server.viewer import Viewer
from websockets.sync.server import Server

if TYPE_CHECKING:
    from ocp_viewer.server import Socket

PAGE_CONNECTED = "dovetail_designer_page_connected"
_MODEL = "D:"
_PAGE = "L:"
_COMMAND = "C:"
_HANDLE: Callable[[Viewer, Socket], None] = ocp_server.handle


@dataclass(slots=True)
class _LastModel:
    message: str | None = None


@dataclass(frozen=True, slots=True)
class _Relay:
    connection: Socket
    viewer: Viewer
    last: _LastModel

    def __iter__(self) -> Iterator[str | bytes]:
        for raw in self.connection:
            text = raw.decode("utf-8") if isinstance(raw, bytes) else raw
            kind = text[:2]
            if kind == _PAGE:
                self.viewer.browser = self
                if self.last.message is not None:
                    self.connection.send(self.last.message)
                continue
            if kind == _MODEL:
                self.last.message = text[2:]
            elif kind == _COMMAND:
                self.viewer.status[PAGE_CONNECTED] = self.viewer.browser is not None
            yield raw

    def send(self, message: str | bytes) -> None:
        self.connection.send(message)


def _quiet() -> None:
    return None


def start(port: int) -> Server:
    """Create the OCP CAD Viewer's server, with two additions this project relies on.

    The stock server relays each model to the page connected at that moment and keeps
    nothing, so a model sent before a page connects is lost, and reloading the page
    leaves it empty. Here the last model is kept and sent to every page that connects,
    and the viewer's status reports, under ``PAGE_CONNECTED``, whether a page is
    connected now. The stock server's console messages about pages connecting, or not
    being connected yet, are left out: the page gets the model either way.

    Args:
        port: Port to serve the viewer on.

    Returns:
        The server, bound but not yet serving.
    """
    last = _LastModel()

    def relaying(viewer: Viewer, ws: Socket) -> None:
        _HANDLE(viewer, _Relay(ws, viewer, last))

    ocp_server.handle = relaying
    viewer, server = ocp_server.create_server({"port": port, "host": "127.0.0.1"})
    viewer.no_browser = _quiet
    return server


def serve(port: int) -> None:
    """Run the viewer until the process is stopped; ``pdm run viewer-stop`` stops it.

    Args:
        port: Port to serve the viewer on.
    """
    start(port).serve_forever()


__all__ = ["PAGE_CONNECTED", "serve", "start"]
