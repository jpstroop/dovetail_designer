from pytest import MonkeyPatch

from dovetail_designer.wizard import prompts


def script(monkeypatch: MonkeyPatch, *answers: str) -> list[str]:
    """Answer the wizard's questions in order; an empty answer takes the suggestion.

    Args:
        monkeypatch: The test's monkeypatch.
        answers: The typed answers.

    Returns:
        The questions asked, filled in as they are asked.
    """
    remaining = list(answers)
    asked: list[str] = []

    def typed(question: str, default: str | None = None) -> str:
        asked.append(question)
        answer = remaining.pop(0)
        return default if answer == "" and default is not None else answer

    monkeypatch.setattr(prompts, "prompt", typed)
    return asked


__all__ = ["script"]
