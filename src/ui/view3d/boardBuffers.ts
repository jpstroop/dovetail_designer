import type { CornerBoard } from "../../core/geometry/corner";
import type { Point3 } from "../../core/geometry/point";
import type { Solid } from "../../core/geometry/solid";
import { sides } from "../../core/geometry/solid";
import { UI } from "../uiConfig";
import { centroid } from "../../core/geometry/vector";
import { dot } from "../../core/geometry/vector";
import { minus } from "../../core/geometry/vector";
import { plus } from "../../core/geometry/vector";
import { ring } from "../../core/geometry/vector";
import { scale } from "../../core/geometry/vector";
import type { Polygon } from "./polygon";
import { difference } from "./polygon";
import { newell } from "./polygon";

/** One board as flat arrays ready for the GPU, in millimeters. */
export interface BoardBuffers {
  /** Triangle corners, three numbers each, wound counterclockwise seen from outside. */
  readonly positions: Float32Array;
  /** Each triangle corner's outward normal. */
  readonly normals: Float32Array;
  /** Line segments for the drawn edges: two points, six numbers, each. */
  readonly edges: Float32Array;
}

interface MeshFace {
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

function fan(points: Polygon): ReadonlyArray<Point3> {
  const fanned: Array<Point3> = [];
  let first: Point3 | undefined;
  let previous: Point3 | undefined;
  for (const point of points) {
    if (first === undefined) {
      first = point;
      continue;
    }
    if (previous !== undefined) {
      fanned.push(first, previous, point);
    }
    previous = point;
  }
  return fanned;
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

function outwardFaces(solid: Solid): ReadonlyArray<MeshFace> {
  const all = polygons(solid);
  const middle = centroid(all.flat());
  return all.flatMap((points): ReadonlyArray<MeshFace> => {
    const [x, y, z] = newell(points);
    const length = Math.hypot(x, y, z);
    if (length < FLAT) {
      return [];
    }
    const outward = dot([x, y, z], minus(centroid(points), middle)) >= 0;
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
  return left.some(({ normal }) => !keys.has(key(scale(normal, -1), NORMAL_SNAP)));
}

interface Split {
  readonly at: number;
  readonly point: Point3;
}

type Corners = ReadonlyMap<number, ReadonlyArray<Point3>>;

function corners(faces: ReadonlyArray<MeshFace>): Corners {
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
  const direction = minus(to, from);
  const squared = dot(direction, direction);
  const length = Math.sqrt(squared);
  const margin = TOLERANCE / length;
  const splits: Array<Split> = [];
  const last = Math.floor((Math.max(from[0], to[0]) + TOLERANCE) / CELL);
  for (let cell = Math.floor((Math.min(from[0], to[0]) - TOLERANCE) / CELL); cell <= last; cell++) {
    for (const point of vertices.get(cell) ?? []) {
      const offset = minus(point, from);
      const along = dot(offset, direction) / squared;
      if (along <= margin || along >= 1 - margin) {
        continue;
      }
      const off = minus(offset, scale(direction, along));
      if (dot(off, off) < TOLERANCE * TOLERANCE) {
        splits.push({ at: along, point });
      }
    }
  }
  splits.sort((a, b) => a.at - b.at);
  return splits.map(({ point }) => point);
}

function plane(normal: Point3, points: Polygon): string {
  const offset = snapped(dot(normal, centroid(points)), SNAP);
  return `${key(normal, NORMAL_SNAP)}|${offset}`;
}

function exposed(faces: ReadonlyArray<MeshFace>): ReadonlyArray<MeshFace> {
  const planes = new Map<string, Array<MeshFace>>();
  for (const face of faces) {
    const id = plane(face.normal, face.points);
    const bucket = planes.get(id);
    if (bucket === undefined) {
      planes.set(id, [face]);
    } else {
      bucket.push(face);
    }
  }
  return faces.flatMap(({ points, normal }) =>
    (planes.get(plane(scale(normal, -1), points)) ?? [])
      .reduce<ReadonlyArray<Polygon>>(
        (parts, hole) => parts.flatMap((part) => difference(part, hole.points, hole.normal)),
        [points],
      )
      .map((part): MeshFace => ({ points: part, normal })),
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
