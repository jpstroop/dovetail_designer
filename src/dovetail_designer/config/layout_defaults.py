from dataclasses import dataclass

from dovetail_designer.config.length import Length
from dovetail_designer.config.units import Units

TAIL_SPACING = Length(1.5 * Units.INCH.millimeters)
PIN_WIDTH_RATIO = 0.5


@dataclass(frozen=True, slots=True)
class LayoutDefaults:
    """Sizes a layout falls back on when its config leaves them out.

    Attributes:
        tails: Number of tails: one per ``TAIL_SPACING`` of dovetailed width, at least one.
        pin_width: Interior pin width at the baseline: ``PIN_WIDTH_RATIO`` of the pin
            board's thickness.
        units: The config's units, for messages about these sizes.
    """

    tails: int
    pin_width: Length
    units: Units

    @staticmethod
    def of(span: float, pin_board_thickness: Length, units: Units) -> LayoutDefaults:
        """Work out the defaults for a joint.

        Args:
            span: Width across which pins and tails are laid out, in millimeters, after
                any miters.
            pin_board_thickness: The pin board's thickness.
            units: The config's units.

        Returns:
            The defaults.
        """
        return LayoutDefaults(
            tails=max(1, round(span / TAIL_SPACING)),
            pin_width=Length(pin_board_thickness * PIN_WIDTH_RATIO),
            units=units,
        )


__all__ = ["PIN_WIDTH_RATIO", "TAIL_SPACING", "LayoutDefaults"]
