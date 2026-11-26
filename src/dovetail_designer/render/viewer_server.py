from socket import create_connection
from threading import Thread
from time import sleep
from webbrowser import open_new_tab

from ocp_vscode import status
from websockets.sync.server import Server

from dovetail_designer.errors import DovetailError
from dovetail_designer.render.viewer_host import PAGE_CONNECTED
from dovetail_designer.render.viewer_host import start

VIEWER_PORT = 3939
VIEWER_URL = f"http://localhost:{VIEWER_PORT}/viewer"
_CONNECT_SECONDS = 0.5
_HOLD_SECONDS = 0.5


def _listening(port: int) -> bool:
    try:
        with create_connection(("localhost", port), timeout=_CONNECT_SECONDS):
            return True
    except OSError:
        return False


def ensure_viewer() -> Server | None:
    """Make sure a viewer is running and a browser page is there to show the next model.

    A viewer already running, such as one started with ``dovetail-designer viewer`` in
    another terminal, is used as it is. Otherwise one starts inside this process, on a
    thread of its own; it runs only while this process does, so the caller keeps the
    process running with ``hold`` for as long as the viewer is wanted. The viewer keeps
    the last model and sends it to any page that connects or reloads. When no page is
    connected, one opens in the default browser.

    Returns:
        The viewer, if this process started it; ``None`` if one was already running.

    Raises:
        DovetailError: If another viewer, which would not keep models for the page,
            already has the port.
    """
    server = None
    if not _listening(VIEWER_PORT):
        server = start(VIEWER_PORT)
        Thread(target=server.serve_forever, name="viewer", daemon=True).start()
    connected = status(port=VIEWER_PORT).get(PAGE_CONNECTED)
    if connected is None:
        raise DovetailError(
            f"another viewer is using port {VIEWER_PORT}, and it can lose models; stop it "
            "(pdm run viewer-stop stops one this project started in the background, or "
            "close the VS Code viewer), then render again"
        )
    if not connected:
        open_new_tab(VIEWER_URL)
    return server


def hold(server: Server) -> None:
    """Keep a viewer this process started running until Ctrl+C, then stop it.

    Args:
        server: The viewer ``ensure_viewer`` started.
    """
    try:
        while True:
            sleep(_HOLD_SECONDS)
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()


__all__ = ["VIEWER_PORT", "VIEWER_URL", "ensure_viewer", "hold"]
