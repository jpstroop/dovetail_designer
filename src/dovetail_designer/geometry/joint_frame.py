from dataclasses import dataclass

from dovetail_designer.config.design import Design
from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.config.through_joint import ThroughJoint
from dovetail_designer.geometry.proud_chamfer import proud_chamfer
from dovetail_designer.spacing.pin_layout import PinLayout


@dataclass(frozen=True, slots=True)
class JointFrame:
    """Joint-type-specific extents of a corner, in millimeters.

    The corner is modeled with the joint width along Z. The tail board's thickness runs
    along X from its outside face at ``x = 0``; the pin board's thickness runs along Y from
    its outside face at ``y = 0``.

    Attributes:
        tail_start: Y of the tails' ends and the pins' narrow faces (0, or the lap).
        span_start: Z where the dovetails begin (0, or the bottom miter width).
        span_end: Z where the dovetails end (the width, less any top miter).
        tail_proud: How far the tails stand proud of the pin board's outside face.
        pin_proud: How far the pins stand proud of the tail board's outside face.
        lap: Solid pin-board thickness in front of the tails (0 for through joints).
    """

    tail_start: float
    span_start: float
    span_end: float
    tail_proud: float
    pin_proud: float
    lap: float

    @staticmethod
    def of(design: Design) -> JointFrame:
        """Work out the frame for a design's joint type.

        Args:
            design: The design.

        Returns:
            The frame.
        """
        match design.joint:
            case HalfBlindJoint(lap=lap):
                return JointFrame(lap, 0.0, design.width, 0.0, design.proud, lap)
            case MiteredJoint(top=top, bottom=bottom):
                start = 0.0 if bottom is None else float(bottom)
                end = design.width - (0.0 if top is None else top)
                return JointFrame(0.0, start, end, design.proud, design.proud, 0.0)
            case ThroughJoint():  # pragma: no branch
                return JointFrame(0.0, 0.0, design.width, design.proud, design.proud, 0.0)

    @staticmethod
    def layout(design: Design) -> tuple[JointFrame, PinLayout]:
        """Work out the frame and fit the design's layout into it.

        Args:
            design: The design.

        Returns:
            The frame and the fitted pin layout.

        Raises:
            DovetailError: If the layout does not fit, or a chamfer given in the config
                is too big for the proud ends.
        """
        frame = JointFrame.of(design)
        depth = design.pin_board.thickness - frame.tail_start
        span = frame.span_end - frame.span_start
        defaults = LayoutDefaults.of(span, design.pin_board.thickness, design.units)
        pins = PinLayout.resolve(
            design.layout.plan(defaults),
            frame.span_start,
            frame.span_end,
            design.slope.inset(depth),
            design.slope.inset(depth + frame.tail_proud),
            design.units,
        )
        proud_chamfer(design, frame, pins)
        return frame, pins


__all__ = ["JointFrame"]
