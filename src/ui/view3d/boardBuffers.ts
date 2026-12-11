import type { CornerBoard } from "../../core/geometry/corner";
import type { Point3 } from "../../core/geometry/point";
import type { Solid } from "../../core/geometry/solid";
import { UI } from "../uiConfig";
import type { Polygon } from "./polygon";
import { difference } from "./polygon";
import { newell } from "./polygon";
import { ring } from "./polygon";

/** One board as flat arrays ready for the GPU, in millimeters. */
export interface BoardBuffers {
  /** Triangle corners, three numbers each, wound counterclockwise seen from outside. */
  readonly positions: Float32Array;
  /** Each triangle corner's outward normal. */
  readonly normals: Float32Array;
  /** Line segments for the drawn edges: two points, six numbers, each. */
  readonly edges: Float32Array;
}

interface Face {
  readonly points: Polygon;
  readonly normal: Point3;
}

const {
  tolerance: TOLERANCE,
  flat: FLAT,
  normalSnap: NORMAL_SNAP,
  cell: CELL,
  gridShift: GRID_SHIFT,
} = UI.mesh;
const SNAP = 1 / TOLERANCE;

function plus(a: Point3, b: Point3): Point3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function at<T>(items: ReadonlyArray<T>, index: number): ReadonlyArray<T> {
  return items.slice(index, index + 1);
}

function rotated<T>(items: ReadonlyArray<T>): ReadonlyArray<T> {
  return [...items.slice(1), ...items.slice(0, 1)];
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
    case "wedge": {
      const [b0, b1, b2, b3] = solid.base;
      const [r0, r1] = solid.ridge;
      const apex = key(r0, SNAP) === key(r1, SNAP);
      return [
        solid.base,
        [b0, b1, r0],
        apex ? [b1, b2, r0] : [b1, b2, r1, r0],
        [b2, b3, r1],
        apex ? [b3, b0, r0] : [b3, b0, r0, r1],
      ];
    }
  }
}

function centroid(points: Polygon): Point3 {
  const sum = points.reduce(plus, [0, 0, 0]);
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

function outwardFaces(solid: Solid): ReadonlyArray<Face> {
  const all = polygons(solid);
  const middle = centroid(all.flat());
  return all.flatMap((points): ReadonlyArray<Face> => {
    const [x, y, z] = newell(points);
    const length = Math.hypot(x, y, z);
    if (length < FLAT) {
      return [];
    }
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

function snapped(value: number, snap: number): number {
  return Math.round(value * snap + GRID_SHIFT);
}

function key(point: Point3, snap: number): string {
  return `${snapped(point[0], snap)},${snapped(point[1], snap)},${snapped(point[2], snap)}`;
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

interface Split {
  readonly at: number;
  readonly point: Point3;
}

type Corners = ReadonlyMap<number, ReadonlyArray<Point3>>;

function corners(faces: ReadonlyArray<Face>): Corners {
  const unique = new Map<string, Point3>();
  for (const { points } of faces) {
    for (const point of points) {
      unique.set(key(point, SNAP), point);
    }
  }
  const cells = new Map<number, Array<Point3>>();
  for (const point of unique.values()) {
    const cell = Math.floor(point[0] / CELL);
    const members = cells.get(cell);
    if (members === undefined) {
      cells.set(cell, [point]);
    } else {
      members.push(point);
    }
  }
  return cells;
}

function stops(from: Point3, to: Point3, vertices: Corners): ReadonlyArray<Point3> {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const squared = dx * dx + dy * dy + dz * dz;
  const length = Math.sqrt(squared);
  const margin = TOLERANCE / length;
  const splits: Array<Split> = [];
  const last = Math.floor((Math.max(from[0], to[0]) + TOLERANCE) / CELL);
  for (let cell = Math.floor((Math.min(from[0], to[0]) - TOLERANCE) / CELL); cell <= last; cell++) {
    for (const point of vertices.get(cell) ?? []) {
      const px = point[0] - from[0];
      const py = point[1] - from[1];
      const pz = point[2] - from[2];
      const along = (px * dx + py * dy + pz * dz) / squared;
      if (along <= margin || along >= 1 - margin) {
        continue;
      }
      const ox = px - along * dx;
      const oy = py - along * dy;
      const oz = pz - along * dz;
      if (ox * ox + oy * oy + oz * oz < TOLERANCE * TOLERANCE) {
        splits.push({ at: along, point });
      }
    }
  }
  splits.sort((a, b) => a.at - b.at);
  return splits.map(({ point }) => point);
}

function plane(normal: Point3, points: Polygon): string {
  const [x, y, z] = centroid(points);
  const offset = snapped(normal[0] * x + normal[1] * y + normal[2] * z, SNAP);
  return `${key(normal, NORMAL_SNAP)}|${offset}`;
}

function exposed(faces: ReadonlyArray<Face>): ReadonlyArray<Face> {
  const planes = new Map<string, Array<Face>>();
  for (const face of faces) {
    const id = plane(face.normal, face.points);
    planes.set(id, [...(planes.get(id) ?? []), face]);
  }
  return faces.flatMap(({ points, normal }) =>
    (planes.get(plane(negated(normal), points)) ?? [])
      .reduce<ReadonlyArray<Polygon>>(
        (parts, hole) => parts.flatMap((part) => difference(part, hole.points, hole.normal)),
        [points],
      )
      .map((part): Face => ({ points: part, normal })),
  );
}

function triangles(points: Polygon, vertices: Corners): ReadonlyArray<Point3> {
  const outline = ring(points).flatMap(([from, to]) => [from, ...stops(from, to, vertices)]);
  if (outline.length === points.length) {
    return fan(points);
  }
  const middle = centroid(outline);
  return ring(outline).flatMap(([from, to]) => [middle, from, to]);
}

/**
 * The triangles and drawn edges of one board. Each convex piece's faces face outward; the parts
 * of faces pressed against another piece are left out, and every face is triangulated through the
 * corners of the board lying on its sides, so the surface closes without cracks. An edge is drawn
 * unless the pieces meeting along it continue a flat face or sit back to back, so seams between
 * pieces of one board don't show.
 */
export function boardBuffers(board: CornerBoard): BoardBuffers {
  const faces = board.solids.flatMap(outwardFaces);
  const surface = exposed(faces);
  const vertices = corners([...faces, ...surface]);
  const positions: Array<number> = [];
  const normals: Array<number> = [];
  for (const { points, normal } of surface) {
    for (const point of triangles(points, vertices)) {
      positions.push(...point);
      normals.push(...normal);
    }
  }
  const segments = new Map<string, Segment>();
  for (const { points, normal } of faces) {
    const facing = key(normal, NORMAL_SNAP);
    for (const [start, end] of ring(points)) {
      let from = start;
      for (const to of [...stops(start, end, vertices), end]) {
        const ends = [key(from, SNAP), key(to, SNAP)].sort();
        const id = ends.join("|");
        const segment = segments.get(id) ?? { from, to, facing: new Map<string, Facing>() };
        const count = segment.facing.get(facing)?.count ?? 0;
        segment.facing.set(facing, { normal, count: count + 1 });
        segments.set(id, segment);
        from = to;
      }
    }
  }
  const edges = [...segments.values()].filter(shows).flatMap(({ from, to }) => [...from, ...to]);
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    edges: Float32Array.from(edges),
  };
}
