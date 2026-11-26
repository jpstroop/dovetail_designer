from math import atan
from math import degrees
from math import isfinite
from re import Pattern
from re import compile

from pydantic import GetCoreSchemaHandler
from pydantic import GetJsonSchemaHandler
from pydantic_core.core_schema import CoreSchema
from pydantic_core.core_schema import no_info_plain_validator_function
from pydantic_core.core_schema import to_string_ser_schema

from dovetail_designer.config.json_dict import JsonDict
from dovetail_designer.config.json_pattern import json_pattern

_RATIO: Pattern[str] = compile(r"\s*1\s*:\s*(?P<run>\d+(?:\.\d+)?)\s*")


class Slope(float):
    """Dovetail slope, stored as the run ``N`` of a ``1:N`` ratio.

    Each sloped face moves sideways one unit for every ``N`` units of depth.
    """

    __slots__ = ()

    @classmethod
    def __get_pydantic_core_schema__(
        cls, source: type[object], handler: GetCoreSchemaHandler
    ) -> CoreSchema:
        return no_info_plain_validator_function(
            Slope._validate, serialization=to_string_ser_schema()
        )

    @classmethod
    def __get_pydantic_json_schema__(
        cls, schema: CoreSchema, handler: GetJsonSchemaHandler
    ) -> JsonDict:
        return {"type": "string", "pattern": json_pattern(_RATIO), "examples": ["1:7", "1:8"]}

    @staticmethod
    def _validate(value: object) -> Slope:
        return value if isinstance(value, Slope) else Slope.parse(value)

    @staticmethod
    def parse(value: object) -> Slope:
        """Parse a ``"1:N"`` config value.

        Args:
            value: The JSON value, which must be a string such as ``"1:7"``.

        Returns:
            The parsed slope.

        Raises:
            ValueError: If the value is not a ``1:N`` ratio string with ``N`` greater than
                zero.
        """
        if not isinstance(value, str):
            raise ValueError(f'slope must be a ratio string such as "1:7", got {value!r}')
        match = _RATIO.fullmatch(value)
        if match is None:
            raise ValueError(f'slope must look like "1:7", got {value!r}')
        run = float(match["run"])
        if run <= 0 or not isfinite(run):
            raise ValueError(f"slope run must be greater than zero, got {value!r}")
        return Slope(run)

    @property
    def angle_degrees(self) -> float:
        """Angle of each sloped face away from square, in degrees."""
        return degrees(atan(1 / self))

    def inset(self, depth: float) -> float:
        """Sideways offset of a sloped face across the given depth.

        Args:
            depth: Distance along the face, in millimeters.

        Returns:
            The offset in millimeters.
        """
        return depth / self

    def __str__(self) -> str:
        return f"1:{float(self):g}"


__all__ = ["Slope"]
