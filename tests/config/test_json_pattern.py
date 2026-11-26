from re import compile
from re import search

from dovetail_designer.config.json_pattern import json_pattern


def test_named_groups_become_plain_and_the_pattern_is_anchored() -> None:
    pattern = json_pattern(compile(r"(?P<whole>\d+)/(?P<den>\d+)"))
    assert pattern == r"^(?:\d+)/(?:\d+)$"
    assert search(pattern, "3/4")
    assert not search(pattern, "x3/4")
