from collections.abc import Callable
from os import utime
from pathlib import Path

from pytest import MonkeyPatch
from pytest import raises

from dovetail_designer.render import watcher
from dovetail_designer.render.watcher import POLL_SECONDS
from dovetail_designer.render.watcher import watch


def test_calls_back_on_each_save_and_not_while_missing(
    tmp_path: Path, monkeypatch: MonkeyPatch
) -> None:
    config = tmp_path / "corner.json"
    config.write_text("{}")
    utime(config, ns=(1_000, 1_000))
    saves: list[Callable[[], object]] = [
        lambda: utime(config, ns=(2_000, 2_000)),
        lambda: None,
        config.unlink,
        lambda: config.write_text("{}"),
    ]
    waits: list[float] = []

    def tick(seconds: float) -> None:
        waits.append(seconds)
        if not saves:
            raise KeyboardInterrupt
        saves.pop(0)()

    changes: list[int] = []
    monkeypatch.setattr(watcher, "sleep", tick)
    with raises(KeyboardInterrupt):
        watch(config, lambda: changes.append(len(waits)))
    assert changes == [1, 4]
    assert set(waits) == {POLL_SECONDS}
