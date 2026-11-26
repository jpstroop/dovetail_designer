from typer import confirm
from typer import echo

from dovetail_designer.config.board import Board
from dovetail_designer.config.design import PIN_SPECIES
from dovetail_designer.config.design import TAIL_SPECIES
from dovetail_designer.config.json_dict import JsonDict
from dovetail_designer.config.slope import Slope
from dovetail_designer.config.species import SPECIES
from dovetail_designer.config.species import species_color
from dovetail_designer.config.units import Units
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.geometry.proud_chamfer import proud_chamfer
from dovetail_designer.render.summary import describe
from dovetail_designer.wizard.config_draft import ConfigDraft
from dovetail_designer.wizard.joint_questions import ask_joint
from dovetail_designer.wizard.layout_questions import ask_layout
from dovetail_designer.wizard.prompts import ask
from dovetail_designer.wizard.prompts import choose

_UNITS = (("in", "inches: 6, 3/4, 1-1/2"), ("mm", "millimeters: 150, 19"))
_INTRO = (
    "Answer each question, or press Enter to take the suggestion in [brackets].\n"
    "Answers that match a suggestion are left out of the file, so it holds only your\n"
    "choices, and those values keep following the defaults if you change others later.\n"
)


_COLOR = "color"
_WOODS = (
    *((name, "") for name in SPECIES),
    (_COLOR, "a color of your own, such as #3b5b7a"),
)


def _hex_color(text: str) -> str:
    if not text.startswith("#"):
        raise ValueError("enter a color as # and six hex digits, such as #3b5b7a")
    species_color(text)
    return text


def _board(draft: ConfigDraft, role: str, species: str) -> None:
    thickness, thick_default = draft.ask_length(
        f"{role.capitalize()} board thickness", Board().thickness
    )
    wood, wood_default = choose(f"{role.capitalize()} board wood:", _WOODS, species)
    if wood == _COLOR:
        wood, _ = ask(f"{role.capitalize()} board color", _hex_color)
    board: JsonDict = {}
    if not thick_default:
        board["thickness"] = thickness
    if not wood_default:
        board["species"] = wood
    if board:
        draft.fields[f"{role}_board"] = board


def _basics(draft: ConfigDraft) -> None:
    width, _ = draft.ask_length("Joint width, across the boards")
    draft.fields["width"] = width
    _board(draft, "tail", TAIL_SPECIES)
    _board(draft, "pin", PIN_SPECIES)
    echo("  Slope is written 1:N, one unit sideways for every N of depth; 1:6 to 1:8 is usual.")
    slope, default = ask("Slope", lambda text: str(Slope.parse(text)), "1:7")
    if not default:
        draft.fields["slope"] = slope


def _joint(draft: ConfigDraft) -> None:
    joint = ask_joint(draft)
    if joint is not None:
        draft.fields["joint"] = joint
    draft.design()
    hidden = (
        "; only the pins, since the lap hides the tails"
        if joint and joint["type"] == "half_blind"
        else ""
    )
    proud, default = draft.ask_length(
        f"How far pins and tails stand proud of the faces{hidden}", 0.0, at_least=0.0
    )
    if not default:
        draft.fields["proud"] = proud


def _layout(draft: ConfigDraft) -> None:
    while True:
        layout = ask_layout(draft)
        draft.fields.pop("layout", None)
        if layout is not None:
            draft.fields["layout"] = layout
        try:
            design = draft.design()
            _, pins = JointFrame.layout(design)
        except DovetailError as error:
            echo(f"\nThat layout doesn't work: {error}\nLet's choose the layout again.\n")
            continue
        echo(f"\n{describe(design, pins)}\n")
        if confirm("Use this layout?", default=True):
            return
        echo("")


def _chamfer(draft: ConfigDraft) -> None:
    design = draft.design()
    if design.proud <= 0:
        return
    frame, layout = JointFrame.layout(design)
    suggested = proud_chamfer(design, frame, layout)
    while True:
        chamfer, default = draft.ask_length(
            "Chamfer around the proud ends, 45 degrees (0 for none)", suggested, at_least=0.0
        )
        if default:
            return
        problem = draft.problem_with("chamfer", chamfer, fitted=True)
        if problem is None:
            draft.fields["chamfer"] = chamfer
            return
        echo(f"  {problem}")


def build_config() -> ConfigDraft:
    """Ask the questions that make a config, each answer deciding what comes next.

    Every answer is checked as it is given, against the answers before it, and the
    layout is fitted and shown before it is accepted.

    Returns:
        The finished draft, whose fields hold only what differs from the defaults.
    """
    echo(_INTRO)
    units, default = choose("Units:", _UNITS, "in")
    draft = ConfigDraft(Units(units))
    if not default:
        draft.fields["units"] = units
    _basics(draft)
    echo("")
    _joint(draft)
    echo("")
    _layout(draft)
    _chamfer(draft)
    return draft


__all__ = ["build_config"]
