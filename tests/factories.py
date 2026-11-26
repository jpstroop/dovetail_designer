from dovetail_designer.config.board import Board
from dovetail_designer.config.design import Design
from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.joint import Joint
from dovetail_designer.config.layout import Layout
from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import Length
from dovetail_designer.config.render_options import RenderOptions
from dovetail_designer.config.through_joint import ThroughJoint
from dovetail_designer.config.units import Units

INCH = 25.4


def inches(value: float) -> Length:
    """Return a length of ``value`` inches."""
    return Length(value * INCH)


DEFAULTS = LayoutDefaults(tails=5, pin_width=Length(8.0), units=Units.MILLIMETER)


def make_design(
    *,
    joint: Joint | None = None,
    layout: Layout | None = None,
    width: float = 6.0,
    tail_thickness: float = 0.5,
    pin_thickness: float = 0.75,
    proud: float = 0.0,
    chamfer: float | None = None,
    species: str | None = None,
    render: RenderOptions | None = None,
    units: Units = Units.INCH,
) -> Design:
    """Build a design in inches with sensible defaults for tests."""
    return Design(
        units=units,
        width=inches(width),
        proud=inches(proud),
        chamfer=None if chamfer is None else inches(chamfer),
        tail_board=Board(thickness=inches(tail_thickness), species=species),
        pin_board=Board(thickness=inches(pin_thickness), species=species),
        joint=ThroughJoint() if joint is None else joint,
        layout=EvenLayout(tails=4, pin_width=inches(0.5)) if layout is None else layout,
        render=RenderOptions() if render is None else render,
    )


__all__ = ["DEFAULTS", "INCH", "inches", "make_design"]
