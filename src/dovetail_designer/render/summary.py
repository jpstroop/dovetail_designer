from dovetail_designer.config.board import Board
from dovetail_designer.config.design import Design
from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.length import Length
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.config.through_joint import ThroughJoint
from dovetail_designer.config.units import Units
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.geometry.proud_chamfer import proud_chamfer
from dovetail_designer.spacing.pin_layout import PinLayout

_ROW = "{:<8}{:>12}{:>12}{:>12}"


def _joint_line(design: Design) -> str:
    units = design.units
    match design.joint:
        case HalfBlindJoint(lap=lap):
            kind = f"Half-blind dovetail with a {lap.format(units)} lap"
        case MiteredJoint(top=top, bottom=bottom):
            edges = [
                f"{name} {miter.format(units)}"
                for name, miter in (("bottom", bottom), ("top", top))
                if miter is not None
            ]
            kind = f"Mitered through dovetail (miters: {', '.join(edges)})"
        case ThroughJoint():  # pragma: no branch
            kind = "Through dovetail"
    angle = f"{design.slope.angle_degrees:.1f}"
    return f"{kind}, {design.slope} slope ({angle} deg), {design.width.format(units)} wide"


def _board_line(name: str, board: Board, species: str, units: Units) -> str:
    return f"{name}: {board.thickness.format(units)} thick, {species}"


def describe(design: Design, layout: PinLayout) -> str:
    """Summarize a fitted joint as text a woodworker can mark out from.

    Positions are measured from the bottom edge. A pin's end width is its narrow face;
    a tail's end width is its wide end.

    Args:
        design: The design.
        layout: The fitted pin layout.

    Returns:
        A multi-line summary.
    """
    units = design.units

    def show(value: float) -> str:
        return Length(value).format(units)

    lines = [
        _joint_line(design),
        _board_line("Tail board", design.tail_board, design.tail_species, units),
        _board_line("Pin board", design.pin_board, design.pin_species, units),
    ]
    if design.proud > 0:
        chamfer = proud_chamfer(design, JointFrame.of(design), layout)
        ends = f", ends chamfered {chamfer.format(units)}" if chamfer > 0 else ""
        lines.append(f"Proud: {design.proud.format(units)}{ends}")
    lines.extend(("", _ROW.format("", "from", "baseline", "end")))
    tails = layout.tails
    for index, pin in enumerate(layout.pins):
        low, high = pin.edges_at(layout.inset)
        lines.append(
            _ROW.format(f"pin {index + 1}", show(pin.low), show(pin.width), show(high - low))
        )
        if index < len(tails):
            tail_low, tail_high = tails[index]
            baseline = tail_high - tail_low
            end = baseline + 2 * layout.inset
            lines.append(
                _ROW.format(f"tail {index + 1}", show(tail_low), show(baseline), show(end))
            )
    return "\n".join(lines)


__all__ = ["describe"]
