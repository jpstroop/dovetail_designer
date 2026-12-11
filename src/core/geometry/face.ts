import type { Point2 } from "./point";

/** A filled outline of the layout drawing. */
export type Face = ReadonlyArray<Point2>;

/** An outline in the tail board's face plane, as (y, z) points, as the main view draws it. */
export function faceOf(section: ReadonlyArray<Point2>): Face {
  return section.map(([y, z]) => [-y, z]);
}
