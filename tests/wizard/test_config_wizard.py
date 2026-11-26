from json import loads
from pathlib import Path

from pytest import MonkeyPatch
from typer.testing import CliRunner

from dovetail_designer import cli
from dovetail_designer.cli import RENDERS
from dovetail_designer.cli import app
from dovetail_designer.config import schema
from dovetail_designer.config.loader import load_design
from dovetail_designer.config.schema import SCHEMA_FILE
from dovetail_designer.config.units import Units
from dovetail_designer.errors import DovetailError
from dovetail_designer.render import viewer

_RUNNER = CliRunner()


def _new(config: Path, *answers: str, render: str = "no") -> str:
    typed = "\n".join((*answers, render)) + "\n"
    result = _RUNNER.invoke(app, ["new", str(config)], input=typed)
    assert result.exit_code == 0, result.output
    return result.stdout


def test_suggestions_only_need_a_width(tmp_path: Path) -> None:
    config = tmp_path / "drawer.json"
    out = _new(config, "", "6", "", "", "", "", "", "", "", "", "", "", "", "")
    assert loads(config.read_text()) == {"$schema": SCHEMA_FILE.as_uri(), "width": "6"}
    assert "Use this layout?" in out
    assert "Render it now?" in out
    assert out.rstrip().endswith(f"render it later with: pdm run dd render {config} --show")


def test_every_answer_changed(tmp_path: Path) -> None:
    config = tmp_path / "box.json"
    answers = [
        "mm",
        "150",
        "12",
        "cherry",
        "18",
        "color",
        "3b5b7a",
        "#3b5b7a",
        "1:8",
        "half_blind",
        "5",
        "1",
        "graduated",
        "5",
        "8",
        "",
        "",
    ]
    out = _new(config, *answers, "", "2", "0.5")
    assert "chamfer (2.0 mm) must be less than the proud (1.0 mm)" in out
    assert loads(config.read_text()) == {
        "$schema": SCHEMA_FILE.as_uri(),
        "units": "mm",
        "width": "150",
        "tail_board": {"thickness": "12", "species": "cherry"},
        "pin_board": {"thickness": "18", "species": "#3b5b7a"},
        "slope": "1:8",
        "joint": {"type": "half_blind", "lap": "5"},
        "proud": "1",
        "layout": {"type": "graduated", "tails": 5, "pin_width": "8"},
        "chamfer": "0.5",
    }
    assert load_design(config).units is Units.MILLIMETER


def test_a_layout_that_does_not_fit_is_asked_again(tmp_path: Path) -> None:
    config = tmp_path / "small.json"
    basics = ["", "2", "", "", "", "", ""]
    too_wide = ["", "", "even", "4", "1", ""]
    out = _new(config, *basics, *too_wide, "", "", "", "", "n", "", "", "", "", "")
    assert "That layout doesn't work: pins add up to" in out
    assert out.count("Use this layout?") == 2
    assert loads(config.read_text())["width"] == "2"


def test_half_blind_proud_says_only_pins_show(tmp_path: Path) -> None:
    config = tmp_path / "front.json"
    out = _new(config, "", "6", "", "", "", "", "", "half_blind", "", "", "", "", "", "", "")
    assert "only the pins, since the lap hides the tails" in out


def test_existing_file_is_kept_unless_replaced(tmp_path: Path) -> None:
    config = tmp_path / "drawer.json"
    config.write_text("{}")
    result = _RUNNER.invoke(app, ["new", str(config)], input="\n")
    assert result.stdout.rstrip().endswith("nothing written")
    assert config.read_text() == "{}"
    _new(config, "y", "", "6", "", "", "", "", "", "", "", "", "", "", "", "")
    assert loads(config.read_text())["width"] == "6"


def test_configs_in_the_project_link_the_schema_relatively(
    tmp_path: Path, monkeypatch: MonkeyPatch
) -> None:
    project = SCHEMA_FILE.parents[1]
    monkeypatch.chdir(project)
    config = Path("examples") / "wizard-test.json"
    try:
        _new(config, "", "6", "", "", "", "", "", "", "", "", "", "", "", "")
        assert loads(config.read_text())["$schema"] == "../schema/dovetail-designer.schema.json"
    finally:
        config.unlink(missing_ok=True)


def test_no_schema_link_without_a_schema_file(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    monkeypatch.setattr(schema, "SCHEMA_FILE", tmp_path / "missing.json")
    config = tmp_path / "drawer.json"
    _new(config, "", "6", "", "", "", "", "", "", "", "", "", "", "", "")
    assert loads(config.read_text()) == {"width": "6"}


_WIDTH_ONLY = ("", "6", "", "", "", "", "", "", "", "", "", "", "", "")


def _exports(monkeypatch: MonkeyPatch) -> list[Path]:
    directories: list[Path] = []

    def record(*args: object) -> tuple[Path, ...]:
        directory = args[3]
        assert isinstance(directory, Path)
        directories.append(directory)
        return (directory / "drawer-layout.svg",)

    monkeypatch.setattr(cli, "export", record)
    return directories


def test_render_now_and_show(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    shown: list[object] = []
    exported = _exports(monkeypatch)
    watched: list[Path] = []

    def ctrl_c(path: Path, on_change: object) -> None:
        watched.append(path)
        raise KeyboardInterrupt

    monkeypatch.setattr(cli, "ensure_viewer", lambda: None)
    monkeypatch.setattr(cli, "watch", ctrl_c)
    monkeypatch.setattr(viewer, "show", lambda *_, **options: shown.append(options["names"]))
    config = tmp_path / "drawer.json"
    out = _new(config, *_WIDTH_ONLY, render="")
    assert exported == [RENDERS]
    assert shown == [["assembled", "exploded"]]
    assert watched == [config]
    assert "wrote renders/drawer-layout.svg" in out
    assert "showing in the viewer" in out
    assert out.rstrip().endswith("stopped watching")


def test_render_now_files_only(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    exported = _exports(monkeypatch)
    out = _new(tmp_path / "drawer.json", *_WIDTH_ONLY, render="files")
    assert exported == [RENDERS]
    assert "showing in the viewer" not in out


def test_render_failure_is_reported(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    def refuse() -> None:
        raise DovetailError("the viewer exited with code 1")

    _exports(monkeypatch)
    monkeypatch.setattr(cli, "ensure_viewer", refuse)
    typed = "\n".join((*_WIDTH_ONLY, "show")) + "\n"
    result = _RUNNER.invoke(app, ["new", str(tmp_path / "drawer.json")], input=typed)
    assert result.exit_code == 1
    assert "error: the viewer exited with code 1" in result.stderr
    assert (tmp_path / "drawer.json").exists()


def test_wood_is_a_numbered_choice(tmp_path: Path) -> None:
    config = tmp_path / "drawer.json"
    answers = ("", "6", "", "3", "", "", *_WIDTH_ONLY[6:])
    out = _new(config, *answers)
    assert "   3. cherry\n" in out
    assert "  12. color        a color of your own, such as #3b5b7a" in out
    assert loads(config.read_text())["tail_board"] == {"species": "cherry"}


def test_a_render_that_cannot_write_is_reported(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    def cannot_write(*args: object) -> tuple[Path, ...]:
        raise DovetailError("could not write renders/drawer-assembled.step")

    monkeypatch.setattr(cli, "export", cannot_write)
    typed = "\n".join((*_WIDTH_ONLY, "files")) + "\n"
    result = _RUNNER.invoke(app, ["new", str(tmp_path / "drawer.json")], input=typed)
    assert result.exit_code == 1
    assert "error: could not write renders/drawer-assembled.step" in result.stderr
    assert (tmp_path / "drawer.json").exists()


def test_proud_ends_suggest_the_chamfer_that_fits(tmp_path: Path) -> None:
    config = tmp_path / "drawer.json"
    answers = ("", "6", "", "", "", "", "", "", "1/8", "", "", "", "", "", "")
    out = _new(config, *answers)
    assert 'Proud: 1/8", ends chamfered 1/32"' in out
    assert 'Chamfer around the proud ends, 45 degrees (0 for none) [1/32"]' in out
    assert "chamfer" not in loads(config.read_text())


def test_without_a_file_it_suggests_a_name_in_designs(
    tmp_path: Path, monkeypatch: MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    typed = "\n".join((*_WIDTH_ONLY, "", "no")) + "\n"
    result = _RUNNER.invoke(app, ["new"], input=typed)
    assert result.exit_code == 0, result.output
    saved = tmp_path / "designs" / "through-even-6in.json"
    assert "Save as [designs/through-even-6in.json]" in result.stdout
    assert loads(saved.read_text())["width"] == "6"
    assert "render it later with: pdm run dd render designs/through-even-6in.json" in (
        result.stdout
    )
