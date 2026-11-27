from enum import StrEnum
from typing import Self

from pydantic import ConfigDict
from pydantic import Field
from pydantic import field_validator
from pydantic import model_validator

from dovetail_designer.config.base import ConfigModel
from dovetail_designer.config.joints import HalfBlindJoint
from dovetail_designer.config.joints import Joint
from dovetail_designer.config.joints import MiteredJoint
from dovetail_designer.config.joints import ThroughJoint
from dovetail_designer.config.layouts import EvenLayout
from dovetail_designer.config.layouts import Layout
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.length import Units
from dovetail_designer.config.slope import Slope
from dovetail_designer.config.species import species_color


class Board(ConfigModel):
    """One of the two boards meeting at the corner.

    Attributes:
        thickness: Board thickness; 3/4" if left out.
        species: Wood species or ``#rrggbb`` color; leave it out for the default (maple
            tails, walnut pins).
    """

    thickness: PositiveLength = Length(0.75 * Units.INCH.millimeters)
    species: str | None = None

    @field_validator("species")
    @classmethod
    def _known_species(cls, species: str | None) -> str | None:
        if species is not None:
            species_color(species)
        return species


class View(StrEnum):
    """How the two boards are placed relative to each other."""

    ASSEMBLED = "assembled"
    EXPLODED = "exploded"


class ExportFormat(StrEnum):
    """File formats a render can write."""

    STEP = "step"
    SVG = "svg"


class RenderOptions(ConfigModel):
    """What to render and which files to write.

    Attributes:
        views: Which views to render: ``"assembled"``, ``"exploded"`` (the tail board pulled
            away), or both.
        explode_gap: Distance the tail board is pulled away in the exploded view;
            leave it out for a quarter of the joint width.
        exports: Which files to write: ``"step"`` for CAD, ``"svg"`` for drawings, including
            the dimensioned layout, or both.
    """

    views: tuple[View, ...] = Field(default=(View.ASSEMBLED, View.EXPLODED), min_length=1)
    explode_gap: PositiveLength | None = None
    exports: tuple[ExportFormat, ...] = (ExportFormat.STEP, ExportFormat.SVG)


_EXPLODE_RATIO = 0.25
TAIL_SPECIES = "maple"
PIN_SPECIES = "walnut"


class Design(ConfigModel):
    """A complete dovetail corner, as read from one config file.

    Attributes:
        units: Units for every length without a unit suffix.
        width: Width of the joint, shared by both boards; the one setting every config
            needs.
        slope: Slope of the tails and pins, as ``"1:N"``: one unit sideways for every N of
            depth.
        proud: How far exposed tails and pins stand proud of the mating board's face; on a
            half-blind joint, only the pins.
        chamfer: 45 degree chamfer around each proud end, less than ``proud`` and small
            enough for the narrowest proud end; leave it out for half the proud, made
            smaller if a narrow end needs it, and 0 for none.
        tail_board: The board the tails are cut on; 3/4" maple if left out.
        pin_board: The board the pins are cut on; 3/4" walnut if left out.
        joint: Joint type; a through dovetail if left out.
        layout: How pins and tails are spaced across the width; an even layout if left
            out.
        render: Views and exports.
        schema_uri: Where editors find the JSON Schema for this file, written as
            ``$schema``; rendering ignores it.
    """

    model_config = ConfigDict(title="Dovetail Designer config")

    schema_uri: str | None = Field(default=None, alias="$schema")
    units: Units = Units.INCH
    width: PositiveLength
    slope: Slope = Slope(7.0)
    proud: Length = Length(0.0)
    chamfer: Length | None = None
    tail_board: Board = Field(default_factory=Board)
    pin_board: Board = Field(default_factory=Board)
    joint: Joint = Field(default_factory=ThroughJoint)
    layout: Layout = Field(default_factory=EvenLayout)
    render: RenderOptions = Field(default_factory=RenderOptions)

    @model_validator(mode="after")
    def _joint_fits(self) -> Self:
        match self.joint:
            case HalfBlindJoint(lap=lap) if lap >= self.pin_board.thickness:
                raise ValueError(
                    f"lap ({lap.format(self.units)}) must be thinner than the pin board "
                    f"({self.pin_board.thickness.format(self.units)})"
                )
            case MiteredJoint(top=top, bottom=bottom) if (top or 0) + (bottom or 0) >= self.width:
                raise ValueError("miters leave no width for the dovetails")
            case _:
                return self

    @model_validator(mode="after")
    def _chamfer_fits(self) -> Self:
        if self.chamfer is not None and 0 < self.proud <= self.chamfer:
            raise ValueError(
                f"chamfer ({self.chamfer.format(self.units)}) must be less than the proud "
                f"({self.proud.format(self.units)})"
            )
        if self.chamfer and not self.proud:
            raise ValueError("chamfer needs proud: only ends that stand proud are chamfered")
        return self

    @property
    def tail_species(self) -> str:
        """The tail board's species or color, defaulting to maple."""
        return self.tail_board.species or TAIL_SPECIES

    @property
    def pin_species(self) -> str:
        """The pin board's species or color, defaulting to walnut."""
        return self.pin_board.species or PIN_SPECIES

    @property
    def explode_gap(self) -> float:
        """Exploded-view gap in millimeters, defaulting to a quarter of the width."""
        gap = self.render.explode_gap
        return self.width * _EXPLODE_RATIO if gap is None else gap


__all__ = [
    "PIN_SPECIES",
    "TAIL_SPECIES",
    "Board",
    "Design",
    "ExportFormat",
    "RenderOptions",
    "View",
]
