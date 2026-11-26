from pathlib import Path

from typer import confirm

from dovetail_designer.config.design import Design
from dovetail_designer.wizard.prompts import ask

DESIGNS = Path("designs")
_SUFFIX = ".json"


def design_name(design: Design) -> str:
    """Name a design after its joint, layout and width.

    Args:
        design: The design.

    Returns:
        A file stem such as ``half-blind-london-6in`` or ``through-even-150mm``.
    """
    width = f"{design.width / design.units.millimeters:g}{design.units.value}"
    return f"{design.joint.type.replace('_', '-')}-{design.layout.type}-{width}"


def free_path(stem: str) -> Path:
    """The first config file in ``DESIGNS`` named after ``stem`` that does not exist yet.

    Args:
        stem: The name, without folder or ``.json``.

    Returns:
        ``designs/<stem>.json``, or with ``-2``, ``-3`` and so on added if taken.
    """
    path = DESIGNS / f"{stem}{_SUFFIX}"
    number = 1
    while path.exists():
        number += 1
        path = DESIGNS / f"{stem}-{number}{_SUFFIX}"
    return path


def _as_path(text: str) -> Path:
    if not text:
        raise ValueError("enter a name for the file")
    path = Path(text)
    if path.parent == Path():
        path = DESIGNS / path
    return path if path.suffix == _SUFFIX else path.with_name(f"{path.name}{_SUFFIX}")


def ask_save_location(design: Design) -> Path:
    """Ask where to save a new config, suggesting a name in ``DESIGNS`` from the design.

    A bare name goes into ``DESIGNS``, and ``.json`` is added if it is missing; a path
    is used as given. Replacing an existing file needs a yes.

    Args:
        design: The design being saved.

    Returns:
        Where to save it.
    """
    suggested = str(free_path(design_name(design)))
    while True:
        path, _ = ask("Save as", _as_path, suggested)
        if not path.exists() or confirm(f"{path} already exists. Replace it?", default=False):
            return path


__all__ = ["DESIGNS", "ask_save_location", "design_name", "free_path"]
