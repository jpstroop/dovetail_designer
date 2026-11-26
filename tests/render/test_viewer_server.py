from collections.abc import Iterator
from socket import socket

from ocp_viewer import server as ocp_server
from pytest import MonkeyPatch
from pytest import fixture
from pytest import raises

from dovetail_designer.errors import DovetailError
from dovetail_designer.render import viewer_server
from dovetail_designer.render.viewer_host import PAGE_CONNECTED
from dovetail_designer.render.viewer_server import _listening
from dovetail_designer.render.viewer_server import ensure_viewer
from dovetail_designer.render.viewer_server import hold


def _listener() -> socket:
    server = socket()
    server.bind(("localhost", 0))
    server.listen()
    return server


@fixture
def free_port() -> int:
    probe = _listener()
    port: int = probe.getsockname()[1]
    probe.close()
    return port


@fixture
def opened(monkeypatch: MonkeyPatch, free_port: int) -> Iterator[list[str]]:
    urls: list[str] = []
    monkeypatch.setattr(viewer_server, "VIEWER_PORT", free_port)
    monkeypatch.setattr(viewer_server, "open_new_tab", urls.append)
    monkeypatch.setattr(ocp_server, "handle", ocp_server.handle)
    yield urls


def _status(monkeypatch: MonkeyPatch, report: dict[str, object]) -> None:
    monkeypatch.setattr(viewer_server, "status", lambda port: report)


def test_listening(free_port: int) -> None:
    assert not _listening(free_port)
    server = _listener()
    try:
        assert _listening(server.getsockname()[1])
    finally:
        server.close()


def test_starts_a_viewer_in_this_process_and_opens_its_page(
    opened: list[str], free_port: int
) -> None:
    server = ensure_viewer()
    try:
        assert server is not None
        assert _listening(free_port)
        assert opened == [viewer_server.VIEWER_URL]
    finally:
        assert server is not None
        server.shutdown()


def test_reuses_a_running_viewer_whose_page_is_open(
    monkeypatch: MonkeyPatch, opened: list[str]
) -> None:
    server = _listener()
    monkeypatch.setattr(viewer_server, "VIEWER_PORT", server.getsockname()[1])
    _status(monkeypatch, {PAGE_CONNECTED: True})
    try:
        assert ensure_viewer() is None
    finally:
        server.close()
    assert opened == []


def test_another_viewer_on_the_port_is_explained(
    monkeypatch: MonkeyPatch, opened: list[str]
) -> None:
    server = _listener()
    monkeypatch.setattr(viewer_server, "VIEWER_PORT", server.getsockname()[1])
    _status(monkeypatch, {"theme": "dark"})
    try:
        with raises(DovetailError, match=r"another viewer is using port .*viewer-stop"):
            ensure_viewer()
    finally:
        server.close()
    assert opened == []


def test_hold_runs_until_ctrl_c_then_stops_the_viewer(
    monkeypatch: MonkeyPatch, opened: list[str], free_port: int
) -> None:
    naps: list[float] = []

    def nap(seconds: float) -> None:
        naps.append(seconds)
        if len(naps) == 3:
            raise KeyboardInterrupt

    server = ensure_viewer()
    assert server is not None
    monkeypatch.setattr(viewer_server, "sleep", nap)
    hold(server)
    assert len(naps) == 3
    assert not _listening(free_port)
