from pydantic import field_validator

from dovetail_designer.config.config_model import ConfigModel
from dovetail_designer.config.length import Length
from dovetail_designer.config.length import PositiveLength
from dovetail_designer.config.species import species_color
from dovetail_designer.config.units import Units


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


__all__ = ["Board"]
