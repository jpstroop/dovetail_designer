import type { Point3 } from "./point";

/** A convex polygon swept along a straight line. */
export interface Prism {
  readonly kind: "prism";
  /** The convex polygon at the start of the sweep. */
  readonly outline: ReadonlyArray<Point3>;
  /** The sweep, from the outline to the far face. */
  readonly extrusion: Point3;
}

/**
 * A chamfered end: a convex polygon on the end plane joined to a larger one, vertex to vertex,
 * at the chamfer's depth. Each side is a flat face, since each edge of `end` is parallel to the
 * matching edge of `base`.
 */
export interface Bevel {
  readonly kind: "bevel";
  /** The end face, inset by the chamfer. */
  readonly end: ReadonlyArray<Point3>;
  /** The full outline, at the chamfer's depth. */
  readonly base: ReadonlyArray<Point3>;
}

/** A convex piece of a board. */
export type Solid = Prism | Bevel;
