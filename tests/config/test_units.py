from dovetail_designer.config.units import Units


def test_millimeters_per_unit() -> None:
    assert Units.INCH.millimeters == 25.4
    assert Units.MILLIMETER.millimeters == 1.0


def test_values_match_config_text() -> None:
    assert Units("in") is Units.INCH
    assert Units("mm") is Units.MILLIMETER
