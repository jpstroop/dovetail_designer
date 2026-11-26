"""Type stub for ``ocp_viewer.server``: the viewer's websocket server."""

from collections.abc import Iterator
from typing import Protocol

from websockets.sync.server import Server

from ocp_viewer.server.viewer import Viewer

class Socket(Protocol):
    def __iter__(self) -> Iterator[str | bytes]: ...
    def send(self, message: str | bytes) -> None: ...

def create_server(params: dict[str, object]) -> tuple[Viewer, Server]: ...
def handle(viewer: Viewer, ws: Socket) -> None: ...
