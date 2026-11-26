from pathlib import Path

from pytest import mark

from dovetail_designer.config.loader import load_design
from dovetail_designer.geometry.joint_frame import JointFrame

_EXAMPLES = sorted((Path(__file__).parents[1] / "examples").glob("*.json"))


@mark.parametrize("example", _EXAMPLES, ids=lambda path: path.name)
def test_every_example_lays_out(example: Path) -> None:
    _, layout = JointFrame.layout(load_design(example))
    assert len(layout.pins) >= 2
