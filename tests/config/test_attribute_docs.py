from dovetail_designer.config.attribute_docs import AttributeDocs

_DOC = """Equal tails separated by ``equal`` pins.

    Second paragraph,
    wrapped.

    Attributes:
        tails: Number of tails.
        pin_width: Width of each pin,
            at the ``baseline``.

    Raises:
        ValueError: Never documented as a field.
    """


def test_reads_summary_and_attributes() -> None:
    docs = AttributeDocs.of(_DOC)
    assert docs.summary == "Equal tails separated by `equal` pins.\n\nSecond paragraph, wrapped."
    assert docs.attributes == {
        "tails": "Number of tails.",
        "pin_width": "Width of each pin, at the `baseline`.",
    }


def test_docstring_without_attributes() -> None:
    assert AttributeDocs.of("Just a summary.") == AttributeDocs("Just a summary.", {})


def test_missing_docstring() -> None:
    assert AttributeDocs.of(None) == AttributeDocs("", {})


def test_stray_continuation_before_any_attribute_ends_the_section() -> None:
    assert AttributeDocs.of("Summary.\n\nAttributes:\n        orphan line\n").attributes == {}
