from pytest import raises

from dovetail_designer.config.species import SPECIES
from dovetail_designer.config.species import species_color


def test_known_species_any_case() -> None:
    assert species_color("Walnut") == SPECIES["walnut"]


def test_hex_color_is_normalized() -> None:
    assert species_color("#AABBCC") == "#aabbcc"


def test_unknown_species_lists_choices() -> None:
    with raises(ValueError, match=r"unknown species 'zebrawood'.*maple"):
        species_color("zebrawood")
