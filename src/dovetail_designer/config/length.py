from collections.abc import Mapping
from enum import StrEnum
from math import ceil
from math import floor
from math import gcd
from math import isfinite
from re import Pattern
from re import compile
from typing import Annotated

from pydantic import AfterValidator
from pydantic import GetCoreSchemaHandler
from pydantic import GetJsonSchemaHandler
from pydantic_core.core_schema import CoreSchema
from pydantic_core.core_schema import ValidationInfo
from pydantic_core.core_schema import plain_serializer_function_ser_schema
from pydantic_core.core_schema import with_info_plain_validator_function

from dovetail_designer.config.base import JsonDict
from dovetail_designer.config.base import json_pattern


class Units(StrEnum):
    """Unit system used for every length written in a config file."""

    INCH = "in"
    MILLIMETER = "mm"

    @property
    def millimeters(self) -> float:
        """Number of millimeters in one of this unit."""
        return 25.4 if self is Units.INCH else 1.0


_TEXT: Pattern[str] = compile(
    r"\s*(?:(?:(?P<whole>\d+)(?:\s*-\s*|\s+))?(?P<num>\d+)\s*/\s*(?P<den>\d+)"
    r"|(?P<number>\d+(?:\.\d+)?))"
    r"\s*(?P<unit>mm|in|\")?\s*"
)
_SUFFIXES: dict[str, Units] = {"mm": Units.MILLIMETER, "in": Units.INCH, '"': Units.INCH}
_SIXTY_FOURTHS = 64
_TENTHS = 10
_SAME = 1e-6
UNITS_CONTEXT = "units"


class Length(float):
    """A non-negative length, stored in millimeters.

    Config files write lengths as numbers in the config's units, or as text such as
    ``"3/4"``, ``"1-1/2"``, ``"1 1/2"``, ``'3/8"'`` or ``"19mm"``. A unit suffix in the
    text overrides the config's units. During validation the config's units come from the
    validation context under ``UNITS_CONTEXT``; ``Length`` instances pass through as-is.
    """

    __slots__ = ()

    @classmethod
    def __get_pydantic_core_schema__(
        cls, source: type[object], handler: GetCoreSchemaHandler
    ) -> CoreSchema:
        return with_info_plain_validator_function(
            Length._validate, serialization=plain_serializer_function_ser_schema(Length._text)
        )

    @staticmethod
    def _text(length: Length) -> str:
        inches = length.format(Units.INCH)
        return f"{float(length):g}mm" if inches.startswith("~") else inches

    @classmethod
    def __get_pydantic_json_schema__(
        cls, schema: CoreSchema, handler: GetJsonSchemaHandler
    ) -> JsonDict:
        return {
            "anyOf": [
                {"type": "number", "minimum": 0},
                {"type": "string", "minLength": 1, "pattern": json_pattern(_TEXT)},
            ],
            "examples": ["3/4", "1-1/2", "0.75", "19mm", '3/8"'],
        }

    @staticmethod
    def _validate(value: object, info: ValidationInfo[Mapping[str, object] | None]) -> Length:
        if isinstance(value, Length):
            return value
        units = None if info.context is None else info.context.get(UNITS_CONTEXT)
        if not isinstance(units, Units):
            raise ValueError("lengths need the config's units; load configs with load_design")
        return Length.parse(value, units)

    @staticmethod
    def parse(value: object, units: Units) -> Length:
        """Parse a config value into a length in millimeters.

        Args:
            value: A JSON number or string.
            units: Units that apply when the value carries no unit suffix.

        Returns:
            The parsed length.

        Raises:
            ValueError: If the value is not a number or length text, or the length is
                negative or not finite.
        """
        match value:
            case bool():
                raise ValueError(f"expected a length, got {value!r}")
            case int() | float():
                millimeters = float(value) * units.millimeters
            case str():
                millimeters = Length._parse_text(value, units)
            case _:
                raise ValueError(f"expected a number or a string such as '3/4', got {value!r}")
        if not isfinite(millimeters) or millimeters < 0:
            raise ValueError(f"length must be a finite, non-negative value, got {value!r}")
        return Length(millimeters)

    @staticmethod
    def _parse_text(text: str, units: Units) -> float:
        match = _TEXT.fullmatch(text)
        if match is None:
            raise ValueError(f"cannot read {text!r} as a length; use forms like 0.75, 3/4 or 1-1/2")
        if match["number"] is not None:
            amount = float(match["number"])
        else:
            denominator = int(match["den"])
            if denominator == 0:
                raise ValueError(f"cannot read {text!r} as a length: zero denominator")
            whole = 0 if match["whole"] is None else int(match["whole"])
            amount = whole + int(match["num"]) / denominator
        unit = _SUFFIXES[match["unit"]] if match["unit"] is not None else units
        return amount * unit.millimeters

    @staticmethod
    def _steps(units: Units) -> float:
        return _SIXTY_FOURTHS / units.millimeters if units is Units.INCH else float(_TENTHS)

    def rounded_up(self, units: Units) -> Length:
        """Round up to the next size ``format`` shows exactly: 1/64" or 0.1 mm.

        For advice such as "at least this wide", where rounding down could fall short.

        Args:
            units: Units whose steps to round to.

        Returns:
            The rounded length.
        """
        steps = Length._steps(units)
        return Length(ceil(self * steps - _SAME) / steps)

    def rounded_down(self, units: Units) -> Length:
        """Round down to the size below that ``format`` shows exactly: 1/64" or 0.1 mm.

        For limits such as "at most this big", where rounding up could overshoot.

        Args:
            units: Units whose steps to round to.

        Returns:
            The rounded length.
        """
        steps = Length._steps(units)
        return Length(floor(self * steps + _SAME) / steps)

    def format(self, units: Units) -> str:
        """Render this length for people, in the given units.

        Inches are shown as the nearest 1/64 fraction, prefixed with ``~`` when rounded.

        Args:
            units: Units to display.

        Returns:
            Text such as ``1 1/2"``, ``~3/16"``, ``12.7 mm`` or ``18 mm``; millimeters show
            a tenth only when the length is not a whole number.
        """
        if units is Units.MILLIMETER:
            tenths = round(self * _TENTHS)
            return f"{tenths // _TENTHS} mm" if tenths % _TENTHS == 0 else f"{tenths / _TENTHS} mm"
        inches = self / units.millimeters
        sixty_fourths = round(inches * _SIXTY_FOURTHS)
        prefix = "" if abs(sixty_fourths / _SIXTY_FOURTHS - inches) < 1e-6 else "~"
        whole, remainder = divmod(sixty_fourths, _SIXTY_FOURTHS)
        if remainder == 0:
            return f'{prefix}{whole}"'
        divisor = gcd(remainder, _SIXTY_FOURTHS)
        fraction = f"{remainder // divisor}/{_SIXTY_FOURTHS // divisor}"
        return f'{prefix}{whole} {fraction}"' if whole else f'{prefix}{fraction}"'


def _require_positive(length: Length) -> Length:
    if length <= 0:
        raise ValueError("must be greater than zero")
    return length


type PositiveLength = Annotated[Length, AfterValidator(_require_positive)]

__all__ = ["UNITS_CONTEXT", "Length", "PositiveLength", "Units"]
