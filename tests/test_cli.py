from collections.abc import Callable
from json import loads
from pathlib import Path

from pytest import MonkeyPatch
from typer.testing import CliRunner

from dovetail_designer import cli
from dovetail_designer.cli import RENDERS
from dovetail_designer.cli import app
from dovetail_designer.config.schema import config_schema
from dovetail_designer.errors import DovetailError
from dovetail_designer.render import viewer
from dovetail_designer.render.viewer_server import VIEWER_URL

_CONFIG = """
{
  "width": "4",
  "tail_board": {"thickness": "1/2"},
  "pin_board": {"thickness": "1/2"},
  "joint": {"type": "through"},
  "layout": {"type": "even", "tails": 2, "pin_width": "PIN"},
  "render": {"views": ["assembled"], "exports": ["step"]}
}
"""

_RUNNER = CliRunner()


def _config(tmp_path: Path, pin_width: str = "1/2") -> Path:
    path = tmp_path / "corner.json"
    path.write_text(_CONFIG.replace("PIN", pin_width))
    return path


def test_layout_prints_the_summary(tmp_path: Path) -> None:
    result = _RUNNER.invoke(app, ["layout", str(_config(tmp_path))])
    assert result.exit_code == 0
    assert result.stdout.startswith("Through dovetail")
    assert list(tmp_path.iterdir()) == [tmp_path / "corner.json"]


def test_layout_reports_errors(tmp_path: Path) -> None:
    result = _RUNNER.invoke(app, ["layout", str(tmp_path / "missing.json")])
    assert result.exit_code == 1
    assert "error:" in result.stderr
    assert "cannot read config" in result.stderr


def test_render_writes_to_out_by_default(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    config = _config(tmp_path)
    monkeypatch.chdir(tmp_path)
    result = _RUNNER.invoke(app, ["render", str(config)])
    assert result.exit_code == 0
    assert (tmp_path / RENDERS / "corner-assembled.step").exists()
    assert not (tmp_path / "corner-assembled.step").exists()
    assert "wrote" in result.stdout


class _Viewer:
    def __init__(self) -> None:
        self.stopped = False

    def shutdown(self) -> None:
        self.stopped = True


def _viewers(monkeypatch: MonkeyPatch, started: _Viewer | None) -> list[object]:
    held: list[object] = []
    monkeypatch.setattr(cli, "ensure_viewer", lambda: started)
    monkeypatch.setattr(cli, "hold", held.append)
    monkeypatch.setattr(viewer, "show", lambda *_, **options: None)
    return held


def _stop_watching(monkeypatch: MonkeyPatch) -> list[Path]:
    watched: list[Path] = []

    def ctrl_c(path: Path, on_change: Callable[[], None]) -> None:
        watched.append(path)
        raise KeyboardInterrupt

    monkeypatch.setattr(cli, "watch", ctrl_c)
    return watched


def test_show_runs_a_viewer_and_watches_until_ctrl_c(
    tmp_path: Path, monkeypatch: MonkeyPatch
) -> None:
    started = _Viewer()
    _viewers(monkeypatch, started)
    watched = _stop_watching(monkeypatch)
    config = _config(tmp_path)
    out = tmp_path / "renders"
    result = _RUNNER.invoke(app, ["render", str(config), "--out", str(out), "--show"])
    assert result.exit_code == 0
    assert (out / "corner-assembled.step").exists()
    assert watched == [config]
    assert f"started the viewer at {VIEWER_URL}" in result.stdout
    assert f"watching {config}; save it to render again" in result.stdout
    assert result.stdout.rstrip().endswith("stopped watching\nstopped the viewer")
    assert started.stopped


def test_show_with_a_running_viewer_still_watches(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    _viewers(monkeypatch, None)
    watched = _stop_watching(monkeypatch)
    config = _config(tmp_path)
    result = _RUNNER.invoke(
        app, ["render", str(config), "--out", str(tmp_path / "renders"), "--show"]
    )
    assert result.exit_code == 0
    assert watched == [config]
    assert "started the viewer" not in result.stdout
    assert result.stdout.rstrip().endswith("stopped watching")


def test_render_alone_writes_files_and_exits(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    watched = _stop_watching(monkeypatch)
    result = _RUNNER.invoke(
        app, ["render", str(_config(tmp_path)), "--out", str(tmp_path / "renders")]
    )
    assert result.exit_code == 0
    assert watched == []
    assert "watching" not in result.stdout


def test_viewer_command_runs_until_ctrl_c(monkeypatch: MonkeyPatch) -> None:
    started = _Viewer()
    held = _viewers(monkeypatch, started)
    result = _RUNNER.invoke(app, ["viewer"])
    assert result.exit_code == 0
    assert held == [started]
    assert f"viewer running at {VIEWER_URL}; press Ctrl+C to stop it" in result.stdout
    assert result.stdout.rstrip().endswith("stopped the viewer")


def test_viewer_command_with_one_already_running(monkeypatch: MonkeyPatch) -> None:
    held = _viewers(monkeypatch, None)
    result = _RUNNER.invoke(app, ["viewer"])
    assert result.exit_code == 0
    assert held == []
    assert f"a viewer is already running at {VIEWER_URL}" in result.stdout


def test_viewer_command_reports_another_viewer(monkeypatch: MonkeyPatch) -> None:
    def refuse() -> None:
        raise DovetailError("another viewer is using port 3939")

    monkeypatch.setattr(cli, "ensure_viewer", refuse)
    result = _RUNNER.invoke(app, ["viewer"])
    assert result.exit_code == 1
    assert "error: another viewer is using port 3939" in result.stderr


def test_render_reports_a_viewer_that_will_not_start(
    tmp_path: Path, monkeypatch: MonkeyPatch
) -> None:
    def refuse() -> None:
        raise DovetailError("the viewer exited with code 1")

    monkeypatch.setattr(cli, "ensure_viewer", refuse)
    out = tmp_path / "renders"
    result = _RUNNER.invoke(app, ["render", str(_config(tmp_path)), "--out", str(out), "--show"])
    assert result.exit_code == 1
    assert "error: the viewer exited with code 1" in result.stderr
    assert not out.exists()


def test_render_reports_layouts_that_do_not_fit(tmp_path: Path) -> None:
    result = _RUNNER.invoke(app, ["render", str(_config(tmp_path, pin_width="3"))])
    assert result.exit_code == 1
    assert "leaving no room for tails" in result.stderr


def _saves(monkeypatch: MonkeyPatch, edits: list[Callable[[], object]]) -> None:
    def fake_watch(path: Path, on_change: Callable[[], None]) -> None:
        for edit in edits:
            edit()
            on_change()
        raise KeyboardInterrupt

    monkeypatch.setattr(cli, "watch", fake_watch)


def test_watch_renders_again_after_each_save_and_keeps_the_camera(
    tmp_path: Path, monkeypatch: MonkeyPatch
) -> None:
    config = _config(tmp_path)
    cameras: list[object] = []
    started = _Viewer()
    monkeypatch.setattr(cli, "ensure_viewer", lambda: started)
    monkeypatch.setattr(
        viewer, "show", lambda *_, **options: cameras.append(options["reset_camera"])
    )
    _saves(monkeypatch, [lambda: config.write_text(config.read_text().replace('"4"', '"5"'))])
    out = tmp_path / "renders"
    result = _RUNNER.invoke(app, ["render", str(config), "--out", str(out), "--show", "--watch"])
    assert result.exit_code == 0
    assert f"watching {config}" in result.stdout
    assert f"{config} changed" in result.stdout
    assert result.stdout.count("Through dovetail") == 2
    assert '5" wide' in result.stdout
    assert [str(camera) for camera in cameras] == ["Camera.RESET", "Camera.KEEP"]
    assert result.stdout.rstrip().endswith("stopped watching\nstopped the viewer")
    assert started.stopped


def test_watch_reports_bad_saves_and_keeps_going(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    config = _config(tmp_path, pin_width="3")
    _saves(
        monkeypatch,
        [lambda: config.write_text("{"), lambda: config.write_text(_CONFIG.replace("PIN", "1/2"))],
    )
    result = _RUNNER.invoke(
        app, ["render", str(config), "--out", str(tmp_path / "renders"), "--watch"]
    )
    assert result.exit_code == 0
    assert "leaving no room for tails" in result.stderr
    assert result.stderr.count("error:") == 2
    assert result.stdout.count("Through dovetail") == 1
    assert (tmp_path / "renders" / "corner-assembled.step").exists()


def test_schema_prints_json() -> None:
    result = _RUNNER.invoke(app, ["schema"])
    assert result.exit_code == 0
    assert result.stdout == config_schema()
    assert loads(result.stdout)["title"] == "Dovetail Designer config"


def test_schema_writes_a_file(tmp_path: Path) -> None:
    target = tmp_path / "schema" / "config.schema.json"
    result = _RUNNER.invoke(app, ["schema", "--out", str(target)])
    assert result.exit_code == 0
    assert result.stdout == f"wrote {target}\n"
    assert target.read_text() == config_schema()
