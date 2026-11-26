from pathlib import Path

from pytest import mark

_EXAMPLES = Path(__file__).parents[1] / "examples"
_PAGE = (_EXAMPLES / "README.md").read_text()


@mark.parametrize("example", sorted(_EXAMPLES.glob("*.json")), ids=lambda path: path.name)
def test_every_example_is_in_the_gallery_with_its_drawings(example: Path) -> None:
    assert f"]({example.name})" in _PAGE, f"add {example.name} to examples/README.md"
    for view in ("exploded", "layout"):
        drawing = f"gallery/{example.stem}-{view}.svg"
        assert f'src="{drawing}"' in _PAGE
        assert (_EXAMPLES / drawing).is_file(), "render the drawings with: pdm run gallery"
