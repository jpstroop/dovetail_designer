from dovetail_designer.spacing.pin import Pin


def test_width() -> None:
    assert Pin(2.0, 7.0).width == 5.0


def test_sloped_sides_move_inward() -> None:
    assert Pin(10.0, 20.0).edges_at(2.0) == (12.0, 18.0)


def test_straight_sides_stay_put() -> None:
    assert Pin(0.0, 10.0, straight_low=True).edges_at(2.0) == (0.0, 8.0)
    assert Pin(0.0, 10.0, straight_high=True).edges_at(2.0) == (2.0, 10.0)
