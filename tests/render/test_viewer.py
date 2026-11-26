from build123d import Compound
from ocp_vscode import Camera
from pytest import MonkeyPatch
from pytest import approx

from dovetail_designer.drawing.layout_view import DIMENSIONS_LABEL
from dovetail_designer.drawing.layout_view import LayoutView
from dovetail_designer.geometry.corner_builder import build_corner
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.render import viewer
from dovetail_designer.render.viewer import show_corner
from dovetail_designer.render.viewer_server import VIEWER_PORT
from tests.factories import INCH
from tests.factories import make_design


def _shown(proud: float, keep_camera: bool = False) -> tuple[list[Compound], dict[str, object]]:
    shown: list[tuple[tuple[object, ...], dict[str, object]]] = []

    def capture(*objects: object, **options: object) -> None:
        shown.append((objects, options))

    design = make_design(proud=proud)
    frame, layout = JointFrame.layout(design)
    view = LayoutView.of(design, frame, layout)
    with MonkeyPatch.context() as patch:
        patch.setattr(viewer, "show", capture)
        show_corner(build_corner(design, frame, layout), view, design, keep_camera)
    ((objects, options),) = shown
    return [item for item in objects if isinstance(item, Compound)], options


def _dimensions(assembly: Compound) -> Compound:
    (found,) = [child for child in assembly.children if child.label == DIMENSIONS_LABEL]
    assert isinstance(found, Compound)
    return found


def test_shows_each_view_stacked_with_its_dimensions() -> None:
    (assembled, exploded), options = _shown(proud=0.0)
    assert options == {
        "names": ["assembled", "exploded"],
        "port": VIEWER_PORT,
        "progress": None,
        "reset_camera": Camera.RESET,
    }
    assert approx(9 * INCH) == exploded.location.position.Z
    assert approx(-1.5 * INCH, abs=0.2) == exploded.bounding_box().min.X
    assert [child.label for child in assembled.children] == [
        "tail board",
        "pin board",
        DIMENSIONS_LABEL,
    ]


def test_dimensions_sit_just_outside_the_tail_board_face() -> None:
    (assembled, exploded), _ = _shown(proud=0.0625)
    flat = _dimensions(assembled).bounding_box()
    assert approx(flat.min.X) == flat.max.X
    assert approx(-0.0625 * INCH - 0.1) == flat.min.X
    assert approx(-1.5 * INCH - 0.1) == _dimensions(exploded).bounding_box().min.X
    assert _dimensions(assembled).color is not None


def test_keeps_the_camera_when_asked() -> None:
    _, options = _shown(proud=0.0, keep_camera=True)
    assert options["reset_camera"] == Camera.KEEP
