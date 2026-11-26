from pytest import raises

from dovetail_designer.config.export_format import ExportFormat
from dovetail_designer.config.length import Length
from dovetail_designer.config.render_options import RenderOptions
from dovetail_designer.config.view import View


def test_defaults() -> None:
    options = RenderOptions()
    assert options.views == (View.ASSEMBLED, View.EXPLODED)
    assert options.exports == (ExportFormat.STEP, ExportFormat.SVG)
    assert options.explode_gap is None


def test_rejects_no_views() -> None:
    with raises(ValueError, match="at least 1 item"):
        RenderOptions(views=())


def test_rejects_zero_gap() -> None:
    with raises(ValueError, match=r"(?s)explode_gap.*must be greater than zero"):
        RenderOptions(explode_gap=Length(0.0))


def test_stl_is_not_an_export() -> None:
    with raises(ValueError, match=r"(?s)exports\.0.*'step' or 'svg'"):
        RenderOptions.model_validate({"exports": ["stl"]})
