import type { Point3 } from "./point";
import { ring } from "./vector";

/** A convex polygon swept along a straight line. */
export interface Prism {
  readonly kind: "prism";
  /** The convex polygon at the start of the sweep. */
  readonly outline: ReadonlyArray<Point3>;
  /** The sweep, from the outline to the far face. */
  readonly extrusion: Point3;
}

/** A prism from its outline and its sweep. */
export function prism(outline: ReadonlyArray<Point3>, extrusion: Point3): Prism {
  return { kind: "prism", outline, extrusion };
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

/**
 * A convex piece tapering from a four-sided base to a ridge: the base's first side joins the
 * ridge's first point and its third side the ridge's second, so each side of the base makes a
 * flat face. When the ridge's ends meet, the piece is a pyramid.
 */
export interface Wedge {
  readonly kind: "wedge";
  /** The base, its corners in order. */
  readonly base: readonly [Point3, Point3, Point3, Point3];
  /** The ridge: the end beside the base's first side, then the end beside its third. */
  readonly ridge: readonly [Point3, Point3];
}

/** A convex piece of a board. */
export type Solid = Prism | Bevel | Wedge;

/**
 * The four-sided faces joining two outlines matched corner to corner, one for each side of `near`,
 * each running from `near` to `far`.
 */
export function sides(
  near: ReadonlyArray<Point3>,
  far: ReadonlyArray<Point3>,
): ReadonlyArray<ReadonlyArray<Point3>> {
  const across: Array<readonly [Point3, Point3]> = [];
  for (const [index, a] of near.entries()) {
    const d = far[index];
    if (d !== undefined) {
      across.push([a, d]);
    }
  }
  return ring(across).map(([[a, d], [b, c]]) => [a, b, c, d]);
}
