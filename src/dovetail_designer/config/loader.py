from pathlib import Path

from pydantic import BaseModel
from pydantic import ConfigDict
from pydantic import ValidationError

from dovetail_designer.config.design import Design
from dovetail_designer.config.length import UNITS_CONTEXT
from dovetail_designer.config.length import Units
from dovetail_designer.errors import DovetailError

_VALUE_ERROR = "Value error, "


class _Header(BaseModel):
    model_config = ConfigDict(extra="ignore")

    units: Units = Units.INCH


def problems(error: ValidationError) -> tuple[str, ...]:
    """List a validation error's problems, each as ``location: message``.

    Args:
        error: The error from validating a config.

    Returns:
        One line per problem, ``(config)`` standing for the whole config.
    """
    return tuple(
        f"{'.'.join(str(part) for part in detail['loc']) or '(config)'}: "
        f"{detail['msg'].removeprefix(_VALUE_ERROR)}"
        for detail in error.errors(include_url=False)
    )


def _describe(path: Path, error: ValidationError) -> str:
    return "\n".join((f"{path}: invalid config", *(f"  {line}" for line in problems(error))))


def load_design(path: Path) -> Design:
    """Read and validate a dovetail config file.

    Lengths are converted to millimeters using the file's ``units`` (inches by default).
    Every problem in the file is reported, each with the location of the offending field.

    Args:
        path: JSON config file.

    Returns:
        The validated design.

    Raises:
        DovetailError: If the file cannot be read or is not a valid config.
    """
    try:
        raw = path.read_bytes()
    except OSError as error:
        raise DovetailError(f"{path}: cannot read config: {error.strerror}") from error
    try:
        units = _Header.model_validate_json(raw).units
        return Design.model_validate_json(raw, context={UNITS_CONTEXT: units})
    except ValidationError as error:
        raise DovetailError(_describe(path, error)) from error


__all__ = ["load_design", "problems"]
