from collections.abc import Iterator
from contextlib import contextmanager
from socket import socket
from threading import Thread

from ocp_viewer import server as ocp_server
from ocp_vscode import status
from pytest import CaptureFixture
from pytest import MonkeyPatch
from pytest import fixture
from websockets.sync.client import ClientConnection
from websockets.sync.client import connect

from dovetail_designer.render import viewer_host
from dovetail_designer.render.viewer_host import PAGE_CONNECTED
from dovetail_designer.render.viewer_host import serve
from dovetail_designer.render.viewer_host import start

_MODEL = '{"model": "corner"}'
_WAIT = 5.0


@fixture
def port(monkeypatch: MonkeyPatch) -> Iterator[int]:
    probe = socket()
    probe.bind(("127.0.0.1", 0))
    free: int = probe.getsockname()[1]
    probe.close()
    monkeypatch.setattr(ocp_server, "handle", ocp_server.handle)
    server = start(free)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield free
    server.shutdown()
    thread.join(_WAIT)


def _render(port: int, message: str = _MODEL) -> None:
    with connect(f"ws://127.0.0.1:{port}") as python:
        python.send(f"D:{message}")


@contextmanager
def _page(port: int) -> Iterator[ClientConnection]:
    with connect(f"ws://127.0.0.1:{port}") as page:
        page.send("L:{}")
        yield page


def _connected(port: int) -> object:
    return status(port=port)[PAGE_CONNECTED]


def test_a_page_that_connects_later_gets_the_last_model(port: int) -> None:
    assert _connected(port) is False
    _render(port, '{"model": "first"}')
    _render(port)
    with _page(port) as page:
        assert page.recv(_WAIT) == _MODEL
        assert _connected(port) is True


def test_a_reloaded_page_gets_the_model_again(port: int) -> None:
    with _page(port) as page:
        _render(port)
        assert page.recv(_WAIT) == _MODEL
    with _page(port) as reloaded:
        assert reloaded.recv(_WAIT) == _MODEL


def test_a_page_with_nothing_to_replay_waits_for_a_model(port: int) -> None:
    with _page(port) as page:
        page.send('U:{"command": "started"}')
        assert _connected(port) is True
        _render(port)
        assert page.recv(_WAIT) == _MODEL
    assert _connected(port) is False


def test_binary_messages_are_read_as_text(port: int) -> None:
    with connect(f"ws://127.0.0.1:{port}") as python:
        python.send(f"D:{_MODEL}".encode())
    with _page(port) as page:
        assert page.recv(_WAIT) == _MODEL


def test_serve_runs_the_started_server(monkeypatch: MonkeyPatch) -> None:
    served: list[int] = []

    class _Server:
        def serve_forever(self) -> None:
            served.append(1)

    monkeypatch.setattr(viewer_host, "start", lambda port: _Server())
    serve(4000)
    assert served == [1]


def test_page_comings_and_goings_print_nothing(port: int, capfd: CaptureFixture[str]) -> None:
    _render(port)
    with _page(port) as page:
        assert page.recv(_WAIT) == _MODEL
    out, err = capfd.readouterr()
    assert "browser" not in (out + err).lower()
