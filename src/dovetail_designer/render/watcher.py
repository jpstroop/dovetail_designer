from collections.abc import Callable
from pathlib import Path
from time import sleep

POLL_SECONDS = 0.5

type _Signature = tuple[int, int] | None


def _signature(path: Path) -> _Signature:
    try:
        status = path.stat()
    except FileNotFoundError:
        return None
    return status.st_mtime_ns, status.st_size


def watch(path: Path, on_change: Callable[[], None]) -> None:
    """Call ``on_change`` each time a file is saved, until interrupted.

    The file is polled every ``POLL_SECONDS``. While it is missing, as it can be for a
    moment while an editor saves, nothing is called.

    Args:
        path: The file to watch.
        on_change: Called after each change.
    """
    seen = _signature(path)
    while True:
        sleep(POLL_SECONDS)
        current = _signature(path)
        if current is not None and current != seen:
            seen = current
            on_change()


__all__ = ["POLL_SECONDS", "watch"]
