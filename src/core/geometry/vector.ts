import type { Point2 } from "./point";
import type { Point3 } from "./point";

/** The sum of `a` and `b`. */
export function plus(a: Point3, b: Point3): Point3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/** `a` less `b`. */
export function minus(a: Point3, b: Point3): Point3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

/** `point` times `factor`. */
export function scale(point: Point3, factor: number): Point3 {
  return [point[0] * factor, point[1] * factor, point[2] * factor];
}

/** The dot product of `a` and `b`. */
export function dot(a: Point3, b: Point3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** The cross product of `a` and `b`. */
export function cross(a: Point3, b: Point3): Point3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** The mean of `points`, which must not be empty. */
export function centroid(points: ReadonlyArray<Point3>): Point3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const point of points) {
    x += point[0];
    y += point[1];
    z += point[2];
  }
  return [x / points.length, y / points.length, z / points.length];
}

/** The point `distance` from `point` along `direction`, `direction` scaled by `distance`. */
export function along(point: Point2, direction: Point2, distance: number): Point2 {
  return [point[0] + direction[0] * distance, point[1] + direction[1] * distance];
}

/** Each item paired with the next, in order, the last closing back to the first. */
export function ring<T extends object>(items: ReadonlyArray<T>): ReadonlyArray<readonly [T, T]> {
  const pairs: Array<readonly [T, T]> = [];
  let from: T | undefined;
  for (const to of items) {
    if (from !== undefined) {
      pairs.push([from, to]);
    }
    from = to;
  }
  const [first] = items;
  if (from !== undefined && first !== undefined) {
    pairs.push([from, first]);
  }
  return pairs;
}
