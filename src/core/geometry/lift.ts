import type { Point2 } from "./point";
import type { Point3 } from "./point";

/** Places a point of a plane polygon in space, on the plane at `at` along the polygon's normal. */
export type Lift = (point: Point2, at: number) => Point3;

/** Places a point (y, z) of a section in the tail board's face plane at depth x. */
export const alongX: Lift = ([y, z], x) => [x, y, z];

/** Places a point (x, z) of an outline in the pin board's face plane at depth y. */
export const acrossY: Lift = ([x, z], y) => [x, y, z];

/** Places a point (x, y) of an outline across the joint's width at height z. */
export const alongZ: Lift = ([x, y], z) => [x, y, z];
