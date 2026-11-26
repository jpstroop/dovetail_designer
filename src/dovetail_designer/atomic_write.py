from collections.abc import Callable
from pathlib import Path

from dovetail_designer.errors import DovetailError


def write_atomically(target: Path, writer: Callable[[Path], bool]) -> Path:
    """Write a file so that it is either complete or absent, never partial.

    The writer fills a hidden staging file beside the target, which then replaces the
    target in one step.

    Args:
        target: The file to write.
        writer: Writes the content to the path it is given; returns whether it succeeded.

    Returns:
        The target.

    Raises:
        DovetailError: If the writer reports failure; the staging file is removed.
    """
    staging = target.with_name(f".{target.stem}.partial{target.suffix}")
    if not writer(staging):
        staging.unlink(missing_ok=True)
        raise DovetailError(f"could not write {target}")
    staging.replace(target)
    return target


def write_text_atomically(target: Path, text: str) -> Path:
    """Write text to a file atomically, as UTF-8.

    Args:
        target: The file to write.
        text: The content.

    Returns:
        The target.
    """
    return write_atomically(target, lambda staging: staging.write_text(text, "utf-8") >= 0)


__all__ = ["write_atomically", "write_text_atomically"]
