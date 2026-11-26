from typing import TYPE_CHECKING

from dovetail_designer.config.design import Design
from dovetail_designer.config.length import Length
from dovetail_designer.errors import DovetailError
from dovetail_designer.spacing.pin_layout import PinLayout

if TYPE_CHECKING:
    from dovetail_designer.geometry.joint_frame import JointFrame

FIT_RATIO = 0.45
PROUD_RATIO = 0.9
DEFAULT_RATIO = 0.5


def _narrowest(design: Design, frame: JointFrame, layout: PinLayout) -> tuple[float, str]:
    ends: list[tuple[float, str]] = []
    for number, pin in enumerate(layout.pins, 1):
        low, high = pin.edges_at(layout.inset)
        ends.append((high - low, f"pin {number}"))
    ends.append((frame.lap or float(design.pin_board.thickness), "the pin board"))
    if frame.tail_proud > 0:
        ends.extend(
            (high - low, f"tail {number}") for number, (low, high) in enumerate(layout.tails, 1)
        )
        ends.append((float(design.tail_board.thickness), "the tail board"))
    return min(ends)


def proud_chamfer(design: Design, frame: JointFrame, layout: PinLayout) -> Length:
    """Size the chamfer around each proud end so it fits every one of them.

    Chamfers on both sides of a proud end must not meet, so none can be more than
    ``FIT_RATIO`` of the narrowest proud end's width, and a chamfer as deep as the proud
    would leave nothing to cut from, so none can be more than ``PROUD_RATIO`` of it. Left
    out of the config, the chamfer is ``DEFAULT_RATIO`` of the proud, made smaller if a
    narrow end needs it and rounded down to a size that prints exactly; given, it must
    fit within both limits.

    Args:
        design: The design.
        frame: The design's joint frame.
        layout: Pins fitted to the frame.

    Returns:
        The chamfer, 0 when nothing stands proud.

    Raises:
        DovetailError: If a chamfer given in the config is too big for the narrowest
            proud end.
    """
    units = design.units
    if design.proud <= 0:
        return Length(0.0)
    width, where = _narrowest(design, frame, layout)
    narrow = f"the proud end of {where}, which is {Length(width).format(units)} at its narrowest"
    limit, reason = min(
        (Length(width * FIT_RATIO).rounded_down(units), narrow),
        (Length(design.proud * PROUD_RATIO).rounded_down(units), "inside the proud"),
    )
    if design.chamfer is None:
        return Length(min(Length(design.proud * DEFAULT_RATIO).rounded_down(units), limit))
    if design.chamfer > limit:
        raise DovetailError(
            f"a {design.chamfer.format(units)} chamfer doesn't fit {reason}; use at most "
            f"{limit.format(units)}"
        )
    return design.chamfer


__all__ = ["DEFAULT_RATIO", "FIT_RATIO", "PROUD_RATIO", "proud_chamfer"]
