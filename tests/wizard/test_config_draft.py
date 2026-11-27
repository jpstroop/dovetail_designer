from pytest import CaptureFixture
from pytest import MonkeyPatch
from pytest import approx
from pytest import raises

from dovetail_designer.config.length import Units
from dovetail_designer.errors import DovetailError
from dovetail_designer.wizard.config_draft import ConfigDraft
from tests.wizard.script import script


def _draft() -> ConfigDraft:
    return ConfigDraft(Units.INCH, {"width": "6"})


def test_design_fills_in_defaults() -> None:
    assert _draft().design().pin_board.thickness == approx(19.05)


def test_design_reports_every_problem() -> None:
    draft = ConfigDraft(Units.INCH, {"width": "wide", "slope": "7"})
    with raises(DovetailError, match=r"width: cannot read 'wide'.*; slope: slope must look like"):
        draft.design()


def test_layout_defaults_follow_the_joint() -> None:
    defaults = ConfigDraft(Units.INCH, {"width": "3"}).layout_defaults()
    assert defaults.tails == 2
    assert defaults.pin_width == approx(9.525)


def test_lengths_are_read_and_shown_in_the_config_units() -> None:
    draft = ConfigDraft(Units.MILLIMETER, {"width": 150})
    assert draft.length("19") == 19.0
    assert draft.show(4.7625) == "4.8 mm"
    assert _draft().show(4.0) == '5/32"'


def test_ask_length_checks_limits(monkeypatch: MonkeyPatch, capsys: CaptureFixture[str]) -> None:
    script(monkeypatch, "0", "1/8", "1", "3/8")
    answer = _draft().ask_length("Lap", 4.7625, at_least=5.0, below=(19.05, "too thick"))
    assert answer == ("3/8", False)
    out = capsys.readouterr().out
    assert 'enter a length of at least 13/64"' in out
    assert 'enter a length less than 3/4": too thick' in out
    script(monkeypatch, "0", "")
    assert _draft().ask_length("Width", 25.4) == ('1"', True)
    assert "enter a length greater than zero" in capsys.readouterr().out
