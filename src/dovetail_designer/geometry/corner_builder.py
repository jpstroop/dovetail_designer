from collections.abc import Sequence
from dataclasses import dataclass

from build123d import Color
from build123d import Compound
from build123d import Face
from build123d import Location
from build123d import Solid
from build123d import Vector
from build123d import Wire

from dovetail_designer.config.design import Design
from dovetail_designer.config.species import species_color
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.geometry.joint_sections import JointSections
from dovetail_designer.geometry.joint_sections import Section
from dovetail_designer.geometry.proud_chamfer import proud_chamfer
from dovetail_designer.spacing.pin_layout import PinLayout

type BoardShape = Solid | Compound


@dataclass(frozen=True, slots=True)
class Corner:
    """The two finished boards of a dovetail corner, labeled and colored.

    Attributes:
        tail_board: The tail board.
        pin_board: The pin board.
    """

    tail_board: BoardShape
    pin_board: BoardShape

    def exploded(self, gap: float) -> Corner:
        """Return a copy with the tail board pulled away along its assembly direction.

        Args:
            gap: Distance to move the tail board, in millimeters.

        Returns:
            The exploded corner.
        """
        return Corner(self.tail_board.moved(Location((-gap, 0.0, 0.0))), self.pin_board)

    def compound(self, *extras: Compound) -> Compound:
        """Return both boards as one assembly, for export or display.

        Args:
            *extras: Further shapes to include, such as dimensions.

        Returns:
            The assembly.
        """
        boards = (self.tail_board.moved(Location()), self.pin_board.moved(Location()))
        return Compound(children=[*boards, *extras])


EXTENSION_RATIO = 0.6
_ON_PLANE = 1e-6
_FACING = 0.5
_X = 0
_Y = 1

type _Point = tuple[float, float, float]


def _prism(outline: Sequence[_Point], direction: _Point) -> Solid:
    face = Face(Wire.make_polygon([Vector(*point) for point in outline]))
    return Solid.extrude(face, Vector(*direction))


def _box(x: tuple[float, float], y: tuple[float, float], z: tuple[float, float]) -> Solid:
    outline = ((x[0], y[0], z[0]), (x[1], y[0], z[0]), (x[1], y[1], z[0]), (x[0], y[1], z[0]))
    return _prism(outline, (0.0, 0.0, z[1] - z[0]))


def _across_tail_board(x_from: float, x_to: float, section: Section) -> Solid:
    return _prism(tuple((x_from, y, z) for y, z in section), (x_to - x_from, 0.0, 0.0))


def _chamfer_ends(board: Solid, axis: int, at: float, size: float, label: str) -> BoardShape:
    ends = [
        face
        for face in board.faces()
        if abs(tuple(face.center())[axis] - at) < _ON_PLANE
        and tuple(face.normal_at())[axis] < -_FACING
    ]
    edges = {edge for face in ends for edge in face.edges()}
    try:
        return board.chamfer(size, None, edges)
    except ValueError as error:
        raise DovetailError(
            f"couldn't cut a {size:.2f} mm chamfer on the {label}'s proud ends; set a smaller "
            '"chamfer" in the config, or 0 for none'
        ) from error


def _finish(
    parts: list[Solid], label: str, species: str, end: tuple[int, float], chamfer: float
) -> BoardShape:
    fused = parts[0].fuse(*parts[1:]).clean()
    axis, at = end
    board = _chamfer_ends(fused, axis, at, chamfer, label) if at < 0 and chamfer > 0 else fused
    board.label = label
    board.color = Color(species_color(species))
    return board


def build_corner(design: Design, frame: JointFrame, layout: PinLayout) -> Corner:
    """Model both boards of a dovetail corner.

    Each board runs past the joint by a length proportional to the joint width.

    Args:
        design: The design.
        frame: The design's joint frame.
        layout: Pins fitted to the frame.

    Returns:
        The modeled corner.
    """
    tail_thickness = float(design.tail_board.thickness)
    pin_thickness = float(design.pin_board.thickness)
    width = float(design.width)
    reach = EXTENSION_RATIO * width
    sections = JointSections.of(design, frame, layout)

    pin_parts = [_box((tail_thickness, tail_thickness + reach), (0.0, pin_thickness), (0.0, width))]
    tail_parts = [_box((0.0, tail_thickness), (pin_thickness, pin_thickness + reach), (0.0, width))]
    pin_parts.extend(
        _across_tail_board(-frame.pin_proud, tail_thickness, section) for section in sections.pins
    )
    tail_parts.extend(
        _across_tail_board(0.0, tail_thickness, section) for section in sections.tails
    )
    for z_from, z_to in sections.miters:
        rise = (0.0, 0.0, z_to - z_from)
        outer = (0.0, 0.0, z_from)
        inner = (tail_thickness, pin_thickness, z_from)
        pin_parts.append(_prism((outer, (tail_thickness, 0.0, z_from), inner), rise))
        tail_parts.append(_prism((outer, (0.0, pin_thickness, z_from), inner), rise))
    chamfer = float(proud_chamfer(design, frame, layout))
    return Corner(
        tail_board=_finish(
            tail_parts, "tail board", design.tail_species, (_Y, -frame.tail_proud), chamfer
        ),
        pin_board=_finish(
            pin_parts, "pin board", design.pin_species, (_X, -frame.pin_proud), chamfer
        ),
    )


__all__ = ["EXTENSION_RATIO", "BoardShape", "Corner", "build_corner"]
