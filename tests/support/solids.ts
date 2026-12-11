import type { CornerBoard } from "../../src/core/geometry/corner";
import type { Point3 } from "../../src/core/geometry/point";
import type { Solid } from "../../src/core/geometry/solid";
import type { Wedge } from "../../src/core/geometry/solid";
import { centroid } from "../../src/core/geometry/vector";
import { cross } from "../../src/core/geometry/vector";
import { dot } from "../../src/core/geometry/vector";
import { minus } from "../../src/core/geometry/vector";
import { plus } from "../../src/core/geometry/vector";
import { ring } from "../../src/core/geometry/vector";
import { scale } from "../../src/core/geometry/vector";

function areaVector(points: ReadonlyArray<Point3>): Point3 {
  return ring(points).reduce<Point3>(
    (sum, [p, q]) => plus(sum, scale(cross(p, q), 0.5)),
    [0, 0, 0],
  );
}

function area(points: ReadonlyArray<Point3>): number {
  return Math.hypot(...areaVector(points));
}

function wedgeVolume(solid: Wedge): number {
  const [b0, b1, b2, b3] = solid.base;
  const [r0, r1] = solid.ridge;
  const faces: ReadonlyArray<readonly [Point3, ...ReadonlyArray<Point3>]> = [
    solid.base,
    [b0, b1, r0],
    [b1, b2, r1, r0],
    [b2, b3, r1],
    [b3, b0, r0, r1],
  ];
  const middle = centroid([...solid.base, ...solid.ridge]);
  return faces.reduce(
    (total, face) => total + Math.abs(dot(areaVector(face), minus(face[0], middle))) / 3,
    0,
  );
}

/** A solid's volume. */
export function volume(solid: Solid): number {
  if (solid.kind === "prism") {
    return Math.abs(dot(areaVector(solid.outline), solid.extrusion));
  }
  if (solid.kind === "wedge") {
    return wedgeVolume(solid);
  }
  const normal = areaVector(solid.base);
  const length = Math.hypot(...normal);
  const unit = scale(normal, 1 / length);
  const height = Math.abs(dot(minus(solid.base[0] ?? [0, 0, 0], solid.end[0] ?? [0, 0, 0]), unit));
  const middle = solid.end.map((p, index) => scale(plus(p, solid.base[index] ?? p), 0.5));
  return (height / 6) * (area(solid.end) + area(solid.base) + 4 * area(middle));
}

/** The volume of a board's solids together. */
export function boardVolume(board: CornerBoard): number {
  return board.solids.reduce((sum, solid) => sum + volume(solid), 0);
}

/** A solid's corners. */
export function solidPoints(solid: Solid): ReadonlyArray<Point3> {
  switch (solid.kind) {
    case "prism":
      return [...solid.outline, ...solid.outline.map((point) => plus(point, solid.extrusion))];
    case "bevel":
      return [...solid.end, ...solid.base];
    case "wedge":
      return [...solid.base, ...solid.ridge];
  }
}

function sides(
  near: ReadonlyArray<Point3>,
  far: ReadonlyArray<Point3>,
): ReadonlyArray<ReadonlyArray<Point3>> {
  const across = near.map((point, index) => [point, far[index] ?? point] as const);
  return ring(across).map(([[a, d], [b, c]]) => [a, b, c, d]);
}

function solidFaces(solid: Solid): ReadonlyArray<ReadonlyArray<Point3>> {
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
      return [solid.base, [b0, b1, r0], [b1, b2, r1, r0], [b2, b3, r1], [b3, b0, r0, r1]];
    }
  }
}

/** Whether a convex solid holds a point, on its faces included. */
export function contains(solid: Solid, point: Point3): boolean {
  const center = centroid(solidPoints(solid));
  return solidFaces(solid).every((face) => {
    const normal = areaVector(face);
    if (Math.hypot(...normal) < 1e-12) {
      return true;
    }
    const first = face[0] ?? center;
    const side = Math.sign(dot(normal, minus(center, first)));
    return side * dot(normal, minus(point, first)) >= -1e-9;
  });
}

/** The least coordinate along `axis` of a board's solids, a prism by its outline. */
export function lowest(board: CornerBoard, axis: 0 | 1 | 2): number {
  const points = board.solids.flatMap((solid) => {
    switch (solid.kind) {
      case "prism":
        return solid.outline;
      case "bevel":
        return [...solid.end, ...solid.base];
      case "wedge":
        return [...solid.base, ...solid.ridge];
    }
  });
  return Math.min(...points.map((point) => point[axis]));
}

/** A board's wedges. */
export function wedges(board: CornerBoard): ReadonlyArray<Wedge> {
  return board.solids.flatMap((solid) => (solid.kind === "wedge" ? [solid] : []));
}
