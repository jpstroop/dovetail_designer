from dovetail_designer.config.design import Design
from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.render.summary import describe
from tests.factories import inches
from tests.factories import make_design


def _describe(design: Design) -> list[str]:
    _, layout = JointFrame.layout(design)
    return describe(design, layout).splitlines()


def test_through_summary() -> None:
    lines = _describe(make_design())
    assert lines[0] == 'Through dovetail, 1:7 slope (8.1 deg), 6" wide'
    assert lines[1] == 'Tail board: 1/2" thick, maple'
    assert lines[2] == 'Pin board: 3/4" thick, walnut'
    assert lines[4].split() == ["from", "baseline", "end"]
    assert lines[5].split() == ["pin", "1", '0"', '1/4"', '~9/64"']
    assert lines[6].split()[:4] == ["tail", "1", '1/4"', '1"']
    assert lines[6].endswith('~1 7/32"')
    assert lines[-1].split()[:2] == ["pin", "5"]
    assert len(lines) == 14


def test_half_blind_summary_names_the_lap_and_species() -> None:
    lines = _describe(make_design(joint=HalfBlindJoint(lap=inches(0.25)), species="oak"))
    assert lines[0].startswith('Half-blind dovetail with a 1/4" lap')
    assert lines[1].endswith("oak")


def test_mitered_summary_lists_only_mitered_edges() -> None:
    lines = _describe(make_design(joint=MiteredJoint(top=inches(0.5))))
    assert lines[0].startswith('Mitered through dovetail (miters: top 1/2")')
    both = _describe(make_design(joint=MiteredJoint(top=inches(0.5), bottom=inches(0.25))))
    assert '(miters: bottom 1/4", top 1/2")' in both[0]


def test_millimeter_summary() -> None:
    lines = _describe(make_design(units=make_design().units.MILLIMETER))
    assert "152.4 mm wide" in lines[0]


def test_proud_line_gives_the_chamfer_used() -> None:
    assert 'Proud: 1/8", ends chamfered 1/16"' in _describe(make_design(proud=0.125))
    assert 'Proud: 1/8"' in _describe(make_design(proud=0.125, chamfer=0.0))
    assert not any(line.startswith("Proud") for line in _describe(make_design()))
