from dataclasses import dataclass
from json import dumps
from pathlib import Path
from typing import Annotated

from typer import Argument
from typer import Exit
from typer import Option
from typer import Typer
from typer import confirm
from typer import echo
from websockets.sync.server import Server

from dovetail_designer.atomic_write import write_text_atomically
from dovetail_designer.config.design import Design
from dovetail_designer.config.loader import load_design
from dovetail_designer.config.schema import config_schema
from dovetail_designer.config.schema import schema_link
from dovetail_designer.drawing.layout_view import LayoutView
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.corner_builder import build_corner
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.render.exporter import export
from dovetail_designer.render.summary import describe
from dovetail_designer.render.viewer import show_corner
from dovetail_designer.render.viewer_server import VIEWER_URL
from dovetail_designer.render.viewer_server import ensure_viewer
from dovetail_designer.render.viewer_server import hold
from dovetail_designer.render.watcher import watch
from dovetail_designer.spacing.pin_layout import PinLayout
from dovetail_designer.wizard.config_wizard import build_config
from dovetail_designer.wizard.prompts import choose
from dovetail_designer.wizard.save_location import ask_save_location

RENDERS = Path("renders")

_RENDER_NOW = (
    ("show", f"write the files to {RENDERS}/, show it, and update it as you edit"),
    ("files", f"just write the files to {RENDERS}/"),
    ("no", "not now"),
)

app = Typer(
    no_args_is_help=True,
    help="Design dovetail corners: build a config, lay it out, render and view it.",
)

_ConfigPath = Annotated[Path, Argument(help="JSON config file.", show_default=False)]


def _fail(error: DovetailError) -> Exit:
    echo(f"error: {error}", err=True)
    return Exit(code=1)


def _plan(config: Path) -> tuple[Design, JointFrame, PinLayout]:
    design = load_design(config)
    frame, layout = JointFrame.layout(design)
    return design, frame, layout


@dataclass(slots=True)
class _Render:
    config: Path
    out: Path
    show: bool
    shown: bool = False
    viewer: Server | None = None

    def run(self) -> None:
        design, frame, layout = _plan(self.config)
        echo(describe(design, layout))
        corner = build_corner(design, frame, layout)
        view = LayoutView.of(design, frame, layout)
        for path in export(corner, view, design, self.out, self.config.stem):
            echo(f"wrote {path}")
        if self.show:
            show_corner(corner, view, design, keep_camera=self.shown)
            self.shown = True
            echo(f"showing in the viewer at {VIEWER_URL}")

    def open_viewer(self) -> None:
        """Find or start the viewer, once, before anything is shown.

        Raises:
            Exit: If the viewer cannot be used, which no save could fix.
        """
        try:
            self.viewer = ensure_viewer()
        except DovetailError as error:
            raise _fail(error) from error
        if self.viewer is not None:
            echo(f"started the viewer at {VIEWER_URL}")

    def keep_watching(self) -> None:
        """Render again on every save until Ctrl+C, then stop any viewer this started."""
        echo(f"\nwatching {self.config}; save it to render again, press Ctrl+C to stop")
        try:
            watch(self.config, self.rerun)
        except KeyboardInterrupt:
            echo("stopped watching")
        finally:
            if self.viewer is not None:
                self.viewer.shutdown()
                echo("stopped the viewer")

    def rerun(self) -> None:
        echo(f"\n{self.config} changed")
        try:
            self.run()
        except DovetailError as error:
            echo(f"error: {error}", err=True)


@app.command("layout")
def layout_command(config: _ConfigPath) -> None:
    """Print pin and tail sizes without modeling the joint."""
    try:
        design, _, layout = _plan(config)
    except DovetailError as error:
        raise _fail(error) from error
    echo(describe(design, layout))


@app.command("render")
def render_command(
    config: _ConfigPath,
    out: Annotated[
        Path, Option(help="Output directory, created if missing; relative to where you run it.")
    ] = RENDERS,
    show: Annotated[
        bool,
        Option(
            help="Also show the joint in the viewer, rendering again each time the config is "
            "saved, until Ctrl+C."
        ),
    ] = False,
    watching: Annotated[
        bool,
        Option(
            "--watch",
            help="Keep running and render again each time the config is saved, until Ctrl+C; "
            "--show does this too.",
        ),
    ] = False,
) -> None:
    """Model the joint, print its layout and write the configured exports.

    Without --show or --watch, this writes the files and exits.
    """
    live = show or watching
    render = _Render(config, out, show)
    if show:
        render.open_viewer()
    try:
        render.run()
    except DovetailError as error:
        if not live:
            raise _fail(error) from error
        echo(f"error: {error}", err=True)
    if live:
        render.keep_watching()


@app.command("new")
def new_command(
    config: Annotated[
        Path | None,
        Argument(help="Config file to create; leave it out to name it at the end, in designs/."),
    ] = None,
) -> None:
    """Build a config by answering questions; each answer decides what is asked next."""
    replacing = config is not None and config.exists()
    if replacing and not confirm(f"{config} already exists. Replace it?", default=False):
        echo("nothing written")
        return
    draft = build_config()
    echo("")
    target = ask_save_location(draft.design()) if config is None else config
    link = schema_link(target)
    document = draft.fields if link is None else {"$schema": link, **draft.fields}
    text = dumps(document, indent=2, ensure_ascii=False) + "\n"
    echo(f"\n{text}")
    target.parent.mkdir(parents=True, exist_ok=True)
    echo(f"wrote {write_text_atomically(target, text)}\n")
    choice, _ = choose("Render it now?", _RENDER_NOW, "show")
    if choice == "no":
        echo(f"render it later with: pdm run dd render {target} --show")
        return
    render = _Render(target, RENDERS, show=choice == "show")
    if render.show:
        render.open_viewer()
    try:
        render.run()
    except DovetailError as error:
        raise _fail(error) from error
    if render.show:
        render.keep_watching()


@app.command("viewer")
def viewer_command() -> None:
    """Run the viewer in this terminal until Ctrl+C; renders with --show elsewhere use it."""
    try:
        started = ensure_viewer()
    except DovetailError as error:
        raise _fail(error) from error
    if started is None:
        echo(f"a viewer is already running at {VIEWER_URL}")
        return
    echo(f"viewer running at {VIEWER_URL}; press Ctrl+C to stop it")
    hold(started)
    echo("stopped the viewer")


@app.command("schema")
def schema_command(
    out: Annotated[
        Path | None, Option(help="Write the schema to this file instead of printing it.")
    ] = None,
) -> None:
    """Print the JSON Schema for config files, for editor completion and checking."""
    text = config_schema()
    if out is None:
        echo(text, nl=False)
        return
    out.parent.mkdir(parents=True, exist_ok=True)
    echo(f"wrote {write_text_atomically(out, text)}")


__all__ = ["RENDERS", "app"]
