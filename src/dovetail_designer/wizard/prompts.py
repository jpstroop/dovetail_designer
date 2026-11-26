from collections.abc import Callable
from collections.abc import Sequence
from math import isfinite

from typer import echo
from typer import prompt

type Answer[T] = tuple[T, bool]


def ask[T](question: str, parse: Callable[[str], T], default: str | None = None) -> Answer[T]:
    """Ask until the answer parses, explaining each rejected answer.

    Args:
        question: The question.
        parse: Turns the typed text into a value; raises ``ValueError`` to reject it.
        default: Text offered as the answer, accepted by pressing Enter; ``None`` makes
            an answer required.

    Returns:
        The value, and whether it came from accepting the default.
    """
    while True:
        text = str(prompt(question) if default is None else prompt(question, default=default))
        try:
            return parse(text.strip()), text == default
        except ValueError as error:
            echo(f"  {error}")


def choose(question: str, options: Sequence[tuple[str, str]], default: str) -> Answer[str]:
    """Ask for one of several named options, listing what each means.

    Args:
        question: The question.
        options: Each option's name and a short explanation.
        default: The name offered as the answer.

    Returns:
        The chosen name, and whether it was the default.
    """
    names = [name for name, _ in options]
    width = max(len(name) for name in names)
    digits = len(str(len(names)))
    echo(question)
    for number, (name, meaning) in enumerate(options, 1):
        echo(f"  {str(number).rjust(digits)}. {name.ljust(width)}  {meaning}".rstrip())

    def pick(text: str) -> str:
        if text.isdigit() and 1 <= int(text) <= len(names):
            return names[int(text) - 1]
        if text in names:
            return text
        raise ValueError(f"choose 1 to {len(names)}, or type one of: {', '.join(names)}")

    choice, _ = ask("Choose", pick, default)
    return choice, choice == default


def whole_number(minimum: int) -> Callable[[str], int]:
    """Make a parser for whole numbers of at least ``minimum``.

    Args:
        minimum: The smallest number accepted.

    Returns:
        The parser.
    """

    def parse(text: str) -> int:
        if not text.isdigit() or int(text) < minimum:
            raise ValueError(f"enter a whole number of at least {minimum}")
        return int(text)

    return parse


def number_in(low: float, high: float | None, low_included: bool) -> Callable[[str], float]:
    """Make a parser for numbers from ``low`` up to, but not including, ``high``.

    Args:
        low: The lower limit.
        high: Numbers must be less than this; ``None`` for no upper limit.
        low_included: Whether ``low`` itself is accepted.

    Returns:
        The parser.
    """
    lower = f"at least {low:g}" if low_included else f"greater than {low:g}"
    rule = lower if high is None else f"{lower} and less than {high:g}"

    def parse(text: str) -> float:
        try:
            value = float(text)
        except ValueError as error:
            raise ValueError(f"enter a number {rule}") from error
        too_low = value < low or (value == low and not low_included)
        if not isfinite(value) or too_low or (high is not None and value >= high):
            raise ValueError(f"enter a number {rule}")
        return value

    return parse


__all__ = ["Answer", "ask", "choose", "number_in", "whole_number"]
