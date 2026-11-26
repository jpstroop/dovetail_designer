from dataclasses import dataclass

from build123d import Compound
from build123d import Location
from build123d import Solid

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


__all__ = ["BoardShape", "Corner"]
