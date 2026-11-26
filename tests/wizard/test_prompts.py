from pytest import CaptureFixture
from pytest import MonkeyPatch
from pytest import mark

from dovetail_designer.wizard.prompts import ask
from dovetail_designer.wizard.prompts import choose
from dovetail_designer.wizard.prompts import number_in
from dovetail_designer.wizard.prompts import whole_number
from tests.wizard.script import script

_OPTIONS = (("even", "equal tails"), ("random", "random tails"))


def test_ask_repeats_until_the_answer_parses(
    monkeypatch: MonkeyPatch, capsys: CaptureFixture[str]
) -> None:
    asked = script(monkeypatch, "lots", " 3 ")
    assert ask("Tails", whole_number(1)) == (3, False)
    assert asked == ["Tails", "Tails"]
    assert "enter a whole number of at least 1" in capsys.readouterr().out


def test_ask_reports_a_taken_default(monkeypatch: MonkeyPatch) -> None:
    script(monkeypatch, "", "4")
    assert ask("Tails", whole_number(1), "4") == (4, True)
    assert ask("Tails", whole_number(1), "5") == (4, False)


@mark.parametrize(("answer", "choice"), [("2", "random"), ("random", "random"), ("", "even")])
def test_choose_by_number_name_or_default(
    monkeypatch: MonkeyPatch, capsys: CaptureFixture[str], answer: str, choice: str
) -> None:
    script(monkeypatch, answer)
    assert choose("Layout:", _OPTIONS, "even") == (choice, choice == "even")
    assert "  2. random  random tails" in capsys.readouterr().out


@mark.parametrize("answer", ["3", "0", "dovetail"])
def test_choose_rejects_other_answers(
    monkeypatch: MonkeyPatch, capsys: CaptureFixture[str], answer: str
) -> None:
    script(monkeypatch, answer, "1")
    assert choose("Layout:", _OPTIONS, "even")[0] == "even"
    assert "choose 1 to 2, or type one of: even, random" in capsys.readouterr().out


@mark.parametrize(
    ("low", "high", "low_included", "text", "accepted"),
    [
        (0.0, None, False, "1.25", True),
        (0.0, None, False, "0", False),
        (0.0, None, True, "0", True),
        (0.0, None, False, "-1", False),
        (0.0, 1.0, True, "0.99", True),
        (0.0, 1.0, True, "1", False),
        (0.0, None, False, "inf", False),
        (0.0, None, False, "nan", False),
        (0.0, None, False, "lots", False),
    ],
)
def test_number_in(
    low: float, high: float | None, low_included: bool, text: str, accepted: bool
) -> None:
    parse = number_in(low, high, low_included)
    try:
        parse(text)
    except ValueError as error:
        assert not accepted
        assert str(error).startswith("enter a number")
    else:
        assert accepted


def test_number_rules_read_naturally() -> None:
    for parse, rule in [
        (number_in(0.0, None, False), "greater than 0"),
        (number_in(0.0, 1.0, True), "at least 0 and less than 1"),
    ]:
        try:
            parse("x")
        except ValueError as error:
            assert str(error) == f"enter a number {rule}"
