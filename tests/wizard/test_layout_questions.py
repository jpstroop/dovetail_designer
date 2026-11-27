from pytest import CaptureFixture
from pytest import MonkeyPatch

from dovetail_designer.config.length import Units
from dovetail_designer.wizard.config_draft import ConfigDraft
from dovetail_designer.wizard.layout_questions import ask_layout
from tests.wizard.script import script


def _draft() -> ConfigDraft:
    return ConfigDraft(Units.INCH, {"width": "6"})


def test_even_with_every_suggestion_is_left_out(monkeypatch: MonkeyPatch) -> None:
    asked = script(monkeypatch, "", "", "", "")
    assert ask_layout(_draft()) is None
    assert asked[1] == 'Number of tails (about one per 1 1/2" of width)'


def test_even_keeps_only_changed_answers(monkeypatch: MonkeyPatch) -> None:
    script(monkeypatch, "even", "3", "1/2", "full")
    assert ask_layout(_draft()) == {
        "type": "even",
        "tails": 3,
        "pin_width": "1/2",
        "end_pins": "full",
    }


def test_exact_end_pins_ask_for_a_width(monkeypatch: MonkeyPatch) -> None:
    script(monkeypatch, "even", "", "", "exact", "")
    assert ask_layout(_draft()) == {"type": "even", "end_pin_width": '3/16"'}


def test_graduated(monkeypatch: MonkeyPatch) -> None:
    script(monkeypatch, "graduated", "", "", "", "")
    assert ask_layout(_draft()) == {"type": "graduated"}
    script(monkeypatch, "graduated", "", "", "1.5", "")
    assert ask_layout(_draft()) == {"type": "graduated", "ratio": 1.5}


def test_london_asks_only_for_the_pin_width(monkeypatch: MonkeyPatch) -> None:
    asked = script(monkeypatch, "london", "", "", "")
    assert ask_layout(_draft()) == {"type": "london"}
    assert asked[1].startswith("Pin width at the baseline, the pin's wide end (often your")
    script(monkeypatch, "london", "5/16", "5", "half")
    assert ask_layout(_draft()) == {
        "type": "london",
        "pin_width": "5/16",
        "tails": 5,
        "end_pins": "half",
    }


def test_random(monkeypatch: MonkeyPatch, capsys: CaptureFixture[str]) -> None:
    script(monkeypatch, "random", "", "", "", "", "", "")
    assert ask_layout(_draft()) == {"type": "random"}
    script(monkeypatch, "random", "5", "7", "1/4", "1/8", "1/2", "0", "full")
    assert ask_layout(_draft()) == {
        "type": "random",
        "tails": 5,
        "seed": 7,
        "pin_width_min": "1/4",
        "pin_width_max": "1/2",
        "variation": 0.0,
        "end_pins": "full",
    }
    assert 'enter a length of at least 1/4"' in capsys.readouterr().out


def test_custom_asks_for_every_pin(monkeypatch: MonkeyPatch) -> None:
    asked = script(monkeypatch, "custom", "2", "", "1/2", "1/4", "")
    assert ask_layout(_draft()) == {
        "type": "custom",
        "pin_widths": ['3/16"', "1/2", "1/4"],
    }
    assert asked[2:5] == [
        "Pin 1 (bottom edge) width at the baseline, its wide end",
        "Pin 2 width at the baseline, its wide end",
        "Pin 3 (top edge) width at the baseline, its wide end",
    ]


def test_custom_weighted_tails(monkeypatch: MonkeyPatch) -> None:
    script(monkeypatch, "custom", "2", "", "", "", "weighted", "3", "")
    assert ask_layout(_draft()) == {
        "type": "custom",
        "pin_widths": ['3/16"', '3/8"', '3/16"'],
        "tail_weights": [3.0, 1.0],
    }
