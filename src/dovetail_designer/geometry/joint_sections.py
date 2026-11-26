from dataclasses import dataclass

from dovetail_designer.config.design import Design
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.spacing.pin_layout import PinLayout

type Section = tuple[tuple[float, float], ...]


@dataclass(frozen=True, slots=True)
class JointSections:
    """The joint's outlines in the tail board's face plane, as ``(y, z)`` points.

    Every outline runs unchanged through the tail board's thickness, so the same outlines
    build the solids and draw the tail board's face.

    Attributes:
        pins: Pin-board material inside the joint: each pin, plus the lap of a half-blind.
        tails: Each tail, including any proud allowance past the pin board's face.
        miters: ``(z_from, z_to)`` bands at the edges taken by miters.
    """

    pins: tuple[Section, ...]
    tails: tuple[Section, ...]
    miters: tuple[tuple[float, float], ...]

    @staticmethod
    def of(design: Design, frame: JointFrame, layout: PinLayout) -> JointSections:
        """Work out the outlines of a fitted joint.

        Args:
            design: The design.
            frame: The design's joint frame.
            layout: Pins fitted to the frame.

        Returns:
            The outlines.
        """
        baseline = float(design.pin_board.thickness)
        width = float(design.width)
        narrow = frame.tail_start
        tail_end = narrow - frame.tail_proud
        tail_inset = layout.inset * (baseline - tail_end) / (baseline - narrow)
        pins: list[Section] = []
        for pin in layout.pins:
            low, high = pin.edges_at(layout.inset)
            pins.append(((baseline, pin.low), (baseline, pin.high), (narrow, high), (narrow, low)))
        if frame.lap > 0:
            pins.append(((0.0, 0.0), (frame.lap, 0.0), (frame.lap, width), (0.0, width)))
        tails = tuple(
            (
                (baseline, low),
                (baseline, high),
                (tail_end, high + tail_inset),
                (tail_end, low - tail_inset),
            )
            for low, high in layout.tails
        )
        bands = ((0.0, frame.span_start), (frame.span_end, width))
        miters = tuple((low, high) for low, high in bands if high > low)
        return JointSections(pins=tuple(pins), tails=tails, miters=miters)


__all__ = ["JointSections", "Section"]
