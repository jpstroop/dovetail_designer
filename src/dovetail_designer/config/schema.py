from json import dumps
from os.path import relpath
from pathlib import Path

from dovetail_designer.config.design import Design

SCHEMA_DIALECT = "https://json-schema.org/draft/2020-12/schema"
SCHEMA_FILE = Path(__file__).parents[3] / "schema" / "dovetail-designer.schema.json"


def config_schema() -> str:
    """Return the JSON Schema for config files, as formatted JSON text.

    Editors use it to complete, describe and check config files that name it in
    ``$schema``.

    Returns:
        The schema, indented, ending with a newline.
    """
    schema = {"$schema": SCHEMA_DIALECT, **Design.model_json_schema()}
    return dumps(schema, indent=2, ensure_ascii=False) + "\n"


def schema_link(config: Path) -> str | None:
    """Return a ``$schema`` value pointing a config at this project's schema file.

    Args:
        config: Where the config will be written.

    Returns:
        The schema file's path relative to the config's folder for a config inside this
        project, its ``file://`` address for one elsewhere, or ``None`` when this copy of
        Dovetail Designer has no schema file, as when installed without its source.
    """
    if not SCHEMA_FILE.is_file():
        return None
    folder = config.resolve().parent
    if not folder.is_relative_to(SCHEMA_FILE.parents[1]):
        return SCHEMA_FILE.as_uri()
    return Path(relpath(SCHEMA_FILE, folder)).as_posix()


__all__ = ["SCHEMA_DIALECT", "SCHEMA_FILE", "config_schema", "schema_link"]
