from typer import echo

from dovetail_designer.config.json_dict import JsonDict
from dovetail_designer.wizard.config_draft import ConfigDraft
from dovetail_designer.wizard.prompts import choose

_LAP_RATIO = 0.25
_JOINTS = (
    ("through", "pins and tails show on both outside faces"),
    ("half_blind", "a lap on the pin board hides the tail ends, as on a drawer front"),
    ("mitered", "a through joint with the top and/or bottom corner mitered"),
)
_EDGE_NAMES = ("bottom", "top")
_MITERED_EDGES = (
    ("bottom", "miter the bottom corner"),
    ("top", "miter the top corner"),
    ("both", "miter both corners"),
)


def _half_blind(draft: ConfigDraft) -> JsonDict:
    pins = draft.design().pin_board.thickness
    lap, _ = draft.ask_length(
        "Lap: the thickness the pin board keeps in front of the tails",
        default=pins * _LAP_RATIO,
        below=(pins, "the lap has to be thinner than the pin board"),
    )
    return {"type": "half_blind", "lap": lap}


def _mitered(draft: ConfigDraft) -> JsonDict:
    design = draft.design()
    edges, _ = choose("Which corners are mitered?", _MITERED_EDGES, "bottom")
    joint: JsonDict = {"type": "mitered"}
    for edge in _EDGE_NAMES if edges == "both" else (edges,):
        taken = (draft.length(str(joint[done])) for done in _EDGE_NAMES if done in joint)
        left = design.width - sum(taken)
        while True:
            width, _ = draft.ask_length(
                f"Width of the {edge} miter, along the joint",
                default=min(design.pin_board.thickness, left / 4),
            )
            trial: JsonDict = {**joint, edge: width}
            problem = draft.problem_with("joint", trial)
            if problem is None:
                joint = trial
                break
            echo(f"  {problem}; the miters have to be less than {draft.show(left)} in all")
    return joint


def ask_joint(draft: ConfigDraft) -> JsonDict | None:
    """Ask for the joint type, then only the fields that type takes.

    Args:
        draft: The config so far, with its width and boards.

    Returns:
        The joint, or ``None`` for a through joint, the default.
    """
    kind, _ = choose("Joint type:", _JOINTS, "through")
    match kind:
        case "half_blind":
            return _half_blind(draft)
        case "mitered":
            return _mitered(draft)
    return None


__all__ = ["ask_joint"]
