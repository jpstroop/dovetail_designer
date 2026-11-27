from pytest import CaptureFixture
from pytest import MonkeyPatch

from dovetail_designer.config.length import Units
from dovetail_designer.wizard.config_draft import ConfigDraft
from dovetail_designer.wizard.joint_questions import ask_joint
from tests.wizard.script import script


def _draft() -> ConfigDraft:
    return ConfigDraft(Units.INCH, {"width": "4", "pin_board": {"thickness": "1/2"}})


def test_through_is_the_default(monkeypatch: MonkeyPatch) -> None:
    script(monkeypatch, "")
    assert ask_joint(_draft()) is None


def test_half_blind_asks_for_a_lap_thinner_than_the_pin_board(
    monkeypatch: MonkeyPatch, capsys: CaptureFixture[str]
) -> None:
    asked = script(monkeypatch, "half_blind", "1/2", "")
    assert ask_joint(_draft()) == {"type": "half_blind", "lap": '1/8"'}
    assert asked[-1].startswith("Lap")
    assert "the lap has to be thinner than the pin board" in capsys.readouterr().out


def test_one_mitered_corner(monkeypatch: MonkeyPatch) -> None:
    script(monkeypatch, "mitered", "top", "3/8")
    assert ask_joint(_draft()) == {"type": "mitered", "top": "3/8"}


def test_both_corners_must_leave_room(
    monkeypatch: MonkeyPatch, capsys: CaptureFixture[str]
) -> None:
    asked = script(monkeypatch, "3", "both", "3", "1", "1/2")
    assert ask_joint(_draft()) == {"type": "mitered", "bottom": "3", "top": "1/2"}
    assert [question for question in asked if "miter" in question] == [
        "Width of the bottom miter, along the joint",
        "Width of the top miter, along the joint",
        "Width of the top miter, along the joint",
    ]
    out = capsys.readouterr().out
    assert "miters leave no width for the dovetails" in out
    assert 'the miters have to be less than 1" in all' in out
