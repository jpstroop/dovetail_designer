import type { Point3 } from "../../core/geometry/point";
import { cross } from "../../core/geometry/vector";
import { dot } from "../../core/geometry/vector";
import { minus } from "../../core/geometry/vector";
import { plus } from "../../core/geometry/vector";
import { ring } from "../../core/geometry/vector";
import { scale } from "../../core/geometry/vector";
import { UI } from "../uiConfig";

/** A convex polygon in space, its corners in order. */
export type Polygon = ReadonlyArray<Point3>;

const { tolerance: TOLERANCE, flat: FLAT } = UI.mesh;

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
    const da = dot(across, minus(a, from));
    const db = dot(across, minus(b, from));
    if (da >= -TOLERANCE) {
      kept.push(a);
    }
    if ((da > TOLERANCE && db < -TOLERANCE) || (da < -TOLERANCE && db > TOLERANCE)) {
      const t = da / (da - db);
      kept.push(plus(a, scale(minus(b, a), t)));
    }
  }
  return kept;
}

function axisRange(points: Polygon, axis: 0 | 1 | 2): readonly [number, number] {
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
    const [low, high] = axisRange(points, axis);
    const [holeLow, holeHigh] = axisRange(hole, axis);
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
    const [x, y, z] = cross(normal, minus(b, a));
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
