import type { Point2 } from "../geometry/point";

/** Which part of a note's text is at its position. */
export type Anchor = "start" | "middle" | "end";

/** A line of text on the layout drawing; vertically, its position is the text's center. */
export interface Note {
  readonly position: Point2;
  readonly text: string;
  readonly anchor: Anchor;
}
