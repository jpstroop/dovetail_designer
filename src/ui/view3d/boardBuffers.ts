import type { CornerBoard } from "../../core/geometry/corner";
import type { Point3 } from "../../core/geometry/point";
import type { Solid } from "../../core/geometry/solid";

/** One board as flat arrays ready for the GPU, in millimeters. */
export interface BoardBuffers {
  /** Triangle corners, three numbers each, wound counterclockwise seen from outside. */
  readonly positions: Float32Array;
  /** Each triangle corner's outward normal. */
  readonly normals: Float32Array;
  /** Line segments for the drawn edges: two points, six numbers, each. */
  readonly edges: Float32Array;
}

type Polygon = ReadonlyArray<Point3>;

interface Face {
  readonly points: Polygon;
  readonly normal: Point3;
}

const SNAP = 1e4;
const NORMAL_SNAP = 1e3;
const FLAT = 1e-12;

function plus(a: Point3, b: Point3): Point3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function at<T>(items: ReadonlyArray<T>, index: number): ReadonlyArray<T> {
  return items.slice(index, index + 1);
}

function rotated<T>(items: ReadonlyArray<T>): ReadonlyArray<T> {
  return [...items.slice(1), ...items.slice(0, 1)];
}

function ring(points: Polygon): ReadonlyArray<readonly [Point3, Point3]> {
  const next = rotated(points);
  return points.flatMap((from, index) => at(next, index).map((to) => [from, to] as const));
}

function sides(near: Polygon, far: Polygon): ReadonlyArray<Polygon> {
  const nearNext = rotated(near);
  const farNext = rotated(far);
  return near.flatMap((a, index) =>
    at(nearNext, index).flatMap((b) =>
      at(farNext, index).flatMap((c) => at(far, index).map((d): Polygon => [a, b, c, d])),
    ),
  );
}

function fan(points: Polygon): ReadonlyArray<Point3> {
  return points
    .slice(0, 1)
    .flatMap((first) =>
      points
        .slice(1, -1)
        .flatMap((b, index) => at(points, index + 2).flatMap((c) => [first, b, c])),
    );
}

function polygons(solid: Solid): ReadonlyArray<Polygon> {
  switch (solid.kind) {
    case "prism": {
      const far = solid.outline.map((point) => plus(point, solid.extrusion));
      return [solid.outline, far, ...sides(solid.outline, far)];
    }
    case "bevel":
      return [solid.end, solid.base, ...sides(solid.end, solid.base)];
  }
}

function centroid(points: Polygon): Point3 {
  const sum = points.reduce(plus, [0, 0, 0]);
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

function newell(points: Polygon): Point3 {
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

function outwardFaces(solid: Solid): ReadonlyArray<Face> {
  const all = polygons(solid);
  const middle = centroid(all.flat());
  return all.flatMap((points): ReadonlyArray<Face> => {
    const [x, y, z] = newell(points);
    const length = Math.hypot(x, y, z);
    if (length < FLAT) return [];
    const center = centroid(points);
    const outward =
      x * (center[0] - middle[0]) + y * (center[1] - middle[1]) + z * (center[2] - middle[2]) >= 0;
    const sign = outward ? 1 : -1;
    return [
      {
        points: outward ? points : [...points].reverse(),
        normal: [(sign * x) / length, (sign * y) / length, (sign * z) / length],
      },
    ];
  });
}

function key(point: Point3, snap: number): string {
  return `${Math.round(point[0] * snap)},${Math.round(point[1] * snap)},${Math.round(point[2] * snap)}`;
}

function negated(point: Point3): Point3 {
  return [-point[0], -point[1], -point[2]];
}

interface Segment {
  readonly from: Point3;
  readonly to: Point3;
  readonly facing: Map<string, Facing>;
}

interface Facing {
  readonly normal: Point3;
  readonly count: number;
}

function shows(segment: Segment): boolean {
  const left = [...segment.facing.values()].filter(({ count }) => count % 2 === 1);
  const keys = new Set(left.map(({ normal }) => key(normal, NORMAL_SNAP)));
  return left.some(({ normal }) => !keys.has(key(negated(normal), NORMAL_SNAP)));
}

/**
 * The triangles and drawn edges of one board. Each convex piece's faces face outward; an edge is
 * drawn unless the pieces meeting along it continue a flat face or sit back to back, so seams
 * between pieces of one board don't show.
 */
export function boardBuffers(board: CornerBoard): BoardBuffers {
  const faces = board.solids.flatMap(outwardFaces);
  const positions: Array<number> = [];
  const normals: Array<number> = [];
  const segments = new Map<string, Segment>();
  for (const { points, normal } of faces) {
    for (const point of fan(points)) {
      positions.push(...point);
      normals.push(...normal);
    }
    const facing = key(normal, NORMAL_SNAP);
    for (const [from, to] of ring(points)) {
      const ends = [key(from, SNAP), key(to, SNAP)].sort();
      const id = ends.join("|");
      const segment = segments.get(id) ?? { from, to, facing: new Map<string, Facing>() };
      const count = segment.facing.get(facing)?.count ?? 0;
      segment.facing.set(facing, { normal, count: count + 1 });
      segments.set(id, segment);
    }
  }
  const edges = [...segments.values()].filter(shows).flatMap(({ from, to }) => [...from, ...to]);
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    edges: Float32Array.from(edges),
  };
}
