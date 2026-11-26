from pathlib import Path

from pytest import CaptureFixture
from pytest import MonkeyPatch
from pytest import mark
from pytest import raises

from dovetail_designer.config.half_blind_joint import HalfBlindJoint
from dovetail_designer.config.london_layout import LondonLayout
from dovetail_designer.config.mitered_joint import MiteredJoint
from dovetail_designer.config.units import Units
from dovetail_designer.wizard import save_location
from dovetail_designer.wizard.save_location import DESIGNS
from dovetail_designer.wizard.save_location import _as_path
from dovetail_designer.wizard.save_location import ask_save_location
from dovetail_designer.wizard.save_location import design_name
from dovetail_designer.wizard.save_location import free_path
from tests.factories import inches
from tests.factories import make_design
from tests.wizard.script import script


def test_names_say_joint_layout_and_width() -> None:
    assert design_name(make_design()) == "through-even-6in"
    lap = HalfBlindJoint(lap=inches(0.25))
    assert design_name(make_design(joint=lap, layout=LondonLayout())) == "half-blind-london-6in"
    assert design_name(make_design(joint=MiteredJoint(top=inches(1)), width=5.5)) == (
        "mitered-even-5.5in"
    )
    assert design_name(make_design(units=Units.MILLIMETER, width=150 / 25.4)) == (
        "through-even-150mm"
    )


def test_free_path_numbers_names_that_are_taken(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    monkeypatch.chdir(tmp_path)
    assert free_path("drawer") == DESIGNS / "drawer.json"
    DESIGNS.mkdir()
    (DESIGNS / "drawer.json").write_text("{}")
    (DESIGNS / "drawer-2.json").write_text("{}")
    assert free_path("drawer") == DESIGNS / "drawer-3.json"


@mark.parametrize(
    ("text", "path"),
    [
        ("drawer", DESIGNS / "drawer.json"),
        ("drawer.json", DESIGNS / "drawer.json"),
        ("box/lid", Path("box/lid.json")),
        ("/tmp/lid.json", Path("/tmp/lid.json")),
    ],
)
def test_answers_become_paths(text: str, path: Path) -> None:
    assert _as_path(text) == path


def test_an_empty_answer_is_refused() -> None:
    with raises(ValueError, match="enter a name for the file"):
        _as_path("")


def test_suggestion_is_taken_with_enter(tmp_path: Path, monkeypatch: MonkeyPatch) -> None:
    monkeypatch.chdir(tmp_path)
    asked = script(monkeypatch, "")
    assert ask_save_location(make_design()) == DESIGNS / "through-even-6in.json"
    assert asked == ["Save as"]


def test_replacing_a_file_needs_a_yes(
    tmp_path: Path, monkeypatch: MonkeyPatch, capsys: CaptureFixture[str]
) -> None:
    monkeypatch.chdir(tmp_path)
    DESIGNS.mkdir()
    (DESIGNS / "drawer.json").write_text("{}")
    answers = [False, True]
    monkeypatch.setattr(save_location, "confirm", lambda question, default: answers.pop(0))
    script(monkeypatch, "drawer", "drawer")
    assert ask_save_location(make_design()) == DESIGNS / "drawer.json"
    assert answers == []
