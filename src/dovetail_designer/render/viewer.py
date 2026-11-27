from build123d import Color
from build123d import Compound
from build123d import Location
from build123d import Plane
from ocp_vscode import Camera
from ocp_vscode import show

from dovetail_designer.config.design import Design
from dovetail_designer.config.design import View
from dovetail_designer.drawing.layout_view import DIMENSIONS_LABEL
from dovetail_designer.drawing.layout_view import LayoutView
from dovetail_designer.geometry.corner_builder import Corner
from dovetail_designer.render.viewer_server import VIEWER_PORT

_VIEW_SPACING_RATIO = 1.5
_CLEARANCE = 0.1
DIMENSION_COLOR = "#e8341c"


def _on_tail_face(dimensions: Compound, face_x: float) -> Compound:
    face = Plane(
        origin=(face_x - _CLEARANCE, 0.0, 0.0), x_dir=(0.0, -1.0, 0.0), z_dir=(-1.0, 0.0, 0.0)
    )
    placed = dimensions.moved(Location(face))
    placed.label = DIMENSIONS_LABEL
    placed.color = Color(DIMENSION_COLOR)
    return placed


def show_corner(
    corner: Corner, layout: LayoutView, design: Design, keep_camera: bool = False
) -> None:
    """Send each configured view to the OCP CAD Viewer, stacked along the joint width.

    Each view carries the layout's dimensions on the tail board's outside face, as its
    own ``dimensions`` object that the viewer's tree can hide and show. The camera
    resets to fit the new joint unless ``keep_camera`` is set. The viewer must already be
    listening on ``VIEWER_PORT``; ``ensure_viewer`` starts one.

    Args:
        corner: The assembled corner.
        layout: The joint's dimensioned layout view.
        design: The design whose views are shown.
        keep_camera: Leave the camera where it is, as when re-showing an edited design.
    """
    step = design.width * _VIEW_SPACING_RATIO
    proud = -float(design.proud)
    assemblies = []
    for index, view in enumerate(design.render.views):
        if view is View.ASSEMBLED:
            placed, face_x = corner, proud
        else:
            placed, face_x = corner.exploded(design.explode_gap), min(-design.explode_gap, proud)
        assembly = placed.compound(_on_tail_face(layout.dimensions, face_x))
        assemblies.append(assembly.moved(Location((0.0, 0.0, index * step))))
    names = [str(view) for view in design.render.views]
    show(
        *assemblies,
        names=names,
        port=VIEWER_PORT,
        progress=None,
        reset_camera=Camera.KEEP if keep_camera else Camera.RESET,
    )


__all__ = ["DIMENSION_COLOR", "show_corner"]
