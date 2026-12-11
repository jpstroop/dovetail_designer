import type { Point3 } from "../../src/core/geometry/point";
import type { BoardBuffers } from "../../src/ui/view3d/boardBuffers";
import { cross } from "../../src/core/geometry/vector";
import { dot } from "../../src/core/geometry/vector";
import { minus } from "../../src/core/geometry/vector";
import { plus } from "../../src/core/geometry/vector";
import { scale } from "../../src/core/geometry/vector";

const NEAR = 1e-3;

interface Triangle {
  readonly corners: readonly [Point3, Point3, Point3];
  readonly normal: Point3;
}

function vertex(values: Float32Array, at: number): Point3 {
  return [values[at] ?? 0, values[at + 1] ?? 0, values[at + 2] ?? 0];
}

function onTriangle(point: Point3, a: Point3, b: Point3, c: Point3, normal: Point3): boolean {
  if (Math.abs(dot(minus(point, a), normal)) > NEAR) {
    return false;
  }
  const v0 = minus(b, a);
  const v1 = minus(c, a);
  const v2 = minus(point, a);
  const d00 = dot(v0, v0);
  const d01 = dot(v0, v1);
  const d11 = dot(v1, v1);
  const d20 = dot(v2, v0);
  const d21 = dot(v2, v1);
  const denominator = d00 * d11 - d01 * d01;
  const v = (d11 * d20 - d01 * d21) / denominator;
  const w = (d00 * d21 - d01 * d20) / denominator;
  const slack = NEAR / Math.sqrt(Math.max(d00, d11));
  return v >= -slack && w >= -slack && v + w <= 1 + slack;
}

function direction(point: Point3): string {
  return point.map((value) => Math.round(value * 100) + 0).join(",");
}

function triangles(buffers: BoardBuffers): ReadonlyArray<Triangle> {
  const all: Array<Triangle> = [];
  for (let at = 0; at < buffers.positions.length; at += 9) {
    all.push({
      corners: [
        vertex(buffers.positions, at),
        vertex(buffers.positions, at + 3),
        vertex(buffers.positions, at + 6),
      ],
      normal: vertex(buffers.normals, at),
    });
  }
  return all;
}

function covered(point: Point3, normal: Point3, all: ReadonlyArray<Triangle>): boolean {
  const key = direction(normal);
  return all.some(
    (triangle) =>
      direction(triangle.normal) === key && onTriangle(point, ...triangle.corners, triangle.normal),
  );
}

/** The middle of each edge a board's buffers draw where its faces don't make a crease. */
export function strayEdges(buffers: BoardBuffers): ReadonlyArray<Point3> {
  const all = triangles(buffers);
  const stray: Array<Point3> = [];
  for (let at = 0; at < buffers.edges.length; at += 6) {
    const from = vertex(buffers.edges, at);
    const to = vertex(buffers.edges, at + 3);
    const middle = scale(plus(from, to), 0.5);
    const along = minus(to, from);
    const unit = scale(along, 1 / Math.hypot(...along));
    const normals = new Map(
      all
        .filter(({ corners, normal }) => onTriangle(middle, ...corners, normal))
        .map(({ normal }) => [direction(normal), normal] as const),
    );
    const sheets = new Map<string, { readonly normal: Point3; readonly side: Point3 }>();
    for (const normal of normals.values()) {
      const across = cross(normal, unit);
      const side = scale(across, 1 / Math.hypot(...across));
      for (const sign of [1, -1]) {
        const toward = scale(side, sign);
        if (covered(plus(middle, scale(toward, 10 * NEAR)), normal, all)) {
          sheets.set(`${direction(normal)}|${direction(toward)}`, { normal, side: toward });
        }
      }
    }
    const shown = [...sheets.values()].filter(
      ({ normal, side }) => !sheets.has(`${direction(scale(normal, -1))}|${direction(side)}`),
    );
    const flat =
      shown.length === 0 ||
      (shown.length === 2 &&
        shown.every(({ normal }) => direction(normal) === direction(shown[0]?.normal ?? normal)));
    if (flat) {
      stray.push(middle);
    }
  }
  return stray;
}

/** Corners of a board's triangles that lie inside another triangle's side. */
export function tJunctions(buffers: BoardBuffers): ReadonlyArray<Point3> {
  const all = triangles(buffers);
  const corners = [
    ...new Map(
      all.flatMap((triangle) =>
        triangle.corners.map((point) => [direction(scale(point, 10)), point] as const),
      ),
    ).values(),
  ];
  const found: Array<Point3> = [];
  for (const {
    corners: [a, b, c],
  } of all) {
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const along = minus(to, from);
      const squared = dot(along, along);
      for (const point of corners) {
        const offset = minus(point, from);
        const at = dot(offset, along) / squared;
        if (at * Math.sqrt(squared) < NEAR || (1 - at) * Math.sqrt(squared) < NEAR) {
          continue;
        }
        const off = minus(offset, scale(along, at));
        if (Math.hypot(...off) < NEAR) {
          found.push(point);
        }
      }
    }
  }
  return found;
}

/** The middle of each triangle with another facing the other way on its back. */
export function backToBack(buffers: BoardBuffers): ReadonlyArray<Point3> {
  const all = triangles(buffers);
  return all
    .map(({ corners: [a, b, c], normal }) => ({
      middle: scale(plus(plus(a, b), c), 1 / 3),
      normal,
    }))
    .filter(({ middle, normal }) => covered(middle, scale(normal, -1), all))
    .map(({ middle }) => middle);
}
