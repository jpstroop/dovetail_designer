from pydantic import JsonValue

type JsonDict = dict[str, JsonValue]

__all__ = ["JsonDict"]
