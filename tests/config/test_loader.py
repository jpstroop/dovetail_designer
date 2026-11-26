from pathlib import Path

from pytest import approx
from pytest import raises

from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.loader import load_design
from dovetail_designer.config.london_layout import LondonLayout
from dovetail_designer.config.through_joint import ThroughJoint
from dovetail_designer.config.units import Units
from dovetail_designer.errors import DovetailError

_INCH_CONFIG = """
{
  "width": "6",
  "slope": "1:8",
  "tail_board": {"thickness": "1/2", "species": "maple"},
  "pin_board": {"thickness": 0.75},
  "joint": {"type": "half_blind", "lap": "3/16"},
  "layout": {"type": "london", "tails": 3, "pin_width": "1/8"},
  "render": {"views": ["exploded"], "exports": ["stl"], "explode_gap": "19mm"}
}
"""


def _config(tmp_path: Path, text: str) -> Path:
    path = tmp_path / "joint.json"
    path.write_text(text)
    return path


def test_loads_inches_by_default(tmp_path: Path) -> None:
    design = load_design(_config(tmp_path, _INCH_CONFIG))
    assert design.units is Units.INCH
    assert design.width == approx(152.4)
    assert design.slope == 8.0
    assert design.pin_board.thickness == approx(19.05)
    assert isinstance(design.joint, HalfBlindJoint)
    assert design.joint.lap == approx(4.7625)
    assert isinstance(design.layout, LondonLayout)
    assert design.layout.pin_width == approx(3.175)
    assert design.render.explode_gap == approx(19.0)


def test_loads_millimeters(tmp_path: Path) -> None:
    text = _INCH_CONFIG.replace('"width": "6"', '"units": "mm", "width": 150')
    design = load_design(_config(tmp_path, text))
    assert design.width == 150.0
    assert design.pin_board.thickness == 0.75


def test_missing_file(tmp_path: Path) -> None:
    with raises(DovetailError, match="cannot read config"):
        load_design(tmp_path / "missing.json")


def test_malformed_json(tmp_path: Path) -> None:
    with raises(DovetailError, match=r"joint.json: invalid config\n  \(config\): Invalid JSON"):
        load_design(_config(tmp_path, "{"))


def test_validation_error_names_the_field(tmp_path: Path) -> None:
    text = _INCH_CONFIG.replace('"lap": "3/16"', '"lap": "3/4"')
    with raises(DovetailError, match=r"\(config\): lap \(3/4\"\) must be thinner"):
        load_design(_config(tmp_path, text))


def test_unknown_field_rejected(tmp_path: Path) -> None:
    text = _INCH_CONFIG.replace('"slope": "1:8",', '"slope": "1:8", "color": "red",')
    with raises(DovetailError, match="color: Extra inputs are not permitted"):
        load_design(_config(tmp_path, text))


def test_bad_length_reports_path(tmp_path: Path) -> None:
    text = _INCH_CONFIG.replace('"width": "6"', '"width": "six"')
    with raises(DovetailError, match="  width: cannot read 'six'"):
        load_design(_config(tmp_path, text))


def test_reports_every_problem(tmp_path: Path) -> None:
    text = _INCH_CONFIG.replace('"width": "6"', '"width": "six"').replace(
        '"tails": 3', '"tails": 0'
    )
    with raises(DovetailError) as caught:
        load_design(_config(tmp_path, text))
    lines = str(caught.value).splitlines()
    assert lines[1:] == [
        "  width: cannot read 'six' as a length; use forms like 0.75, 3/4 or 1-1/2",
        "  layout.london.tails: Input should be greater than or equal to 1",
    ]


def test_schema_link_is_accepted_and_ignored(tmp_path: Path) -> None:
    text = _INCH_CONFIG.replace("{", '{"$schema": "../schema/dovetail-designer.schema.json",', 1)
    design = load_design(_config(tmp_path, text))
    assert design.schema_uri == "../schema/dovetail-designer.schema.json"
    assert design.model_copy(update={"schema_uri": None}) == load_design(
        _config(tmp_path, _INCH_CONFIG)
    )


def test_width_alone_is_a_complete_config(tmp_path: Path) -> None:
    design = load_design(_config(tmp_path, '{"width": "6"}'))
    assert isinstance(design.joint, ThroughJoint)
    assert isinstance(design.layout, EvenLayout)
    assert design.tail_board.thickness == design.pin_board.thickness == approx(19.05)
    assert (design.tail_species, design.pin_species) == ("maple", "walnut")
