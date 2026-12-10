import type { Point3 } from "../../core/geometry/point";

/** A convex polygon in space, its corners in order. */
export type Polygon = ReadonlyArray<Point3>;

/** How close two points, or a point and a line, must be to count as touching, in millimeters. */
export const TOLERANCE = 1e-4;

const FLAT = 1e-12;

/** Each side of a polygon as its two ends, in order, the last closing back to the first corner. */
export function ring(points: Polygon): ReadonlyArray<readonly [Point3, Point3]> {
  const next = [...points.slice(1), ...points.slice(0, 1)];
  return points.flatMap((from, index) =>
    next.slice(index, index + 1).map((to) => [from, to] as const),
  );
}

/**
 * A polygon's normal by Newell's method: it points the way the corners turn counterclockwise, and
 * its length is twice the polygon's area.
 */
export function newell(points: Polygon): Point3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const [a, b] of ring(points)) {
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return [x, y, z];
}

function solid(points: Polygon): boolean {
  return points.length > 2 && Math.hypot(...newell(points)) > TOLERANCE;
}

function cut(points: Polygon, from: Point3, across: Point3): Polygon {
  const kept: Array<Point3> = [];
  for (const [a, b] of ring(points)) {
    const da =
      across[0] * (a[0] - from[0]) + across[1] * (a[1] - from[1]) + across[2] * (a[2] - from[2]);
    const db =
      across[0] * (b[0] - from[0]) + across[1] * (b[1] - from[1]) + across[2] * (b[2] - from[2]);
    if (da >= -TOLERANCE) {
      kept.push(a);
    }
    if ((da > TOLERANCE && db < -TOLERANCE) || (da < -TOLERANCE && db > TOLERANCE)) {
      const t = da / (da - db);
      kept.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]);
    }
  }
  return kept;
}

function bounds(points: Polygon, axis: 0 | 1 | 2): readonly [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (const point of points) {
    low = Math.min(low, point[axis]);
    high = Math.max(high, point[axis]);
  }
  return [low, high];
}

function apart(points: Polygon, hole: Polygon): boolean {
  return ([0, 1, 2] as const).some((axis) => {
    const [low, high] = bounds(points, axis);
    const [holeLow, holeHigh] = bounds(hole, axis);
    const overlap = Math.min(high, holeHigh) - Math.max(low, holeLow);
    return overlap < TOLERANCE && Math.max(high - low, holeHigh - holeLow) > TOLERANCE;
  });
}

/**
 * The parts of a polygon that `hole`, a polygon in the same plane wound counterclockwise about
 * `normal`, leaves uncovered, as convex polygons. A polygon the hole doesn't overlap comes back
 * whole.
 */
export function difference(points: Polygon, hole: Polygon, normal: Point3): ReadonlyArray<Polygon> {
  if (apart(points, hole)) {
    return [points];
  }
  const parts: Array<Polygon> = [];
  let rest = points;
  for (const [a, b] of ring(hole)) {
    const x = normal[1] * (b[2] - a[2]) - normal[2] * (b[1] - a[1]);
    const y = normal[2] * (b[0] - a[0]) - normal[0] * (b[2] - a[2]);
    const z = normal[0] * (b[1] - a[1]) - normal[1] * (b[0] - a[0]);
    const length = Math.hypot(x, y, z);
    if (length < FLAT) {
      continue;
    }
    const outside = cut(rest, a, [-x / length, -y / length, -z / length]);
    if (solid(outside)) {
      parts.push(outside);
    }
    rest = cut(rest, a, [x / length, y / length, z / length]);
    if (!solid(rest)) {
      return [points];
    }
  }
  return parts;
}
