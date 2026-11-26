from pathlib import Path

from pytest import raises

from dovetail_designer.atomic_write import write_atomically
from dovetail_designer.atomic_write import write_text_atomically
from dovetail_designer.errors import DovetailError


def test_failed_writer_leaves_nothing_behind(tmp_path: Path) -> None:
    def fail(path: Path) -> bool:
        path.write_text("partial")
        return False

    target = tmp_path / "joint.step"
    with raises(DovetailError, match="could not write"):
        write_atomically(target, fail)
    assert list(tmp_path.iterdir()) == []


def test_text_replaces_the_target_whole(tmp_path: Path) -> None:
    target = tmp_path / "schema.json"
    target.write_text("old")
    assert write_text_atomically(target, "new\n") == target
    assert target.read_text() == "new\n"
    assert list(tmp_path.iterdir()) == [target]
