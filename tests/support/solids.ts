import type { CornerBoard } from "../../src/core/geometry/corner";
import type { Point3 } from "../../src/core/geometry/point";
import type { Solid } from "../../src/core/geometry/solid";
import type { Wedge } from "../../src/core/geometry/solid";
import { dot } from "./vectors";
import { minus } from "./vectors";
import { plus } from "./vectors";

function areaVector(points: ReadonlyArray<Point3>): Point3 {
  return points.reduce<Point3>(
    (sum, p, index) => {
      const q = points[(index + 1) % points.length] ?? p;
      return [
        sum[0] + (p[1] * q[2] - p[2] * q[1]) / 2,
        sum[1] + (p[2] * q[0] - p[0] * q[2]) / 2,
        sum[2] + (p[0] * q[1] - p[1] * q[0]) / 2,
      ];
    },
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
  const points = [...solid.base, ...solid.ridge];
  const sum = points.reduce<Point3>(
    (total, p) => [total[0] + p[0], total[1] + p[1], total[2] + p[2]],
    [0, 0, 0],
  );
  const middle: Point3 = [sum[0] / 6, sum[1] / 6, sum[2] / 6];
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
  const unit: Point3 = [normal[0] / length, normal[1] / length, normal[2] / length];
  const height = Math.abs(dot(minus(solid.base[0] ?? [0, 0, 0], solid.end[0] ?? [0, 0, 0]), unit));
  const middle = solid.end.map((p, index): Point3 => {
    const q = solid.base[index] ?? p;
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  });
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

function solidFaces(solid: Solid): ReadonlyArray<ReadonlyArray<Point3>> {
  switch (solid.kind) {
    case "prism": {
      const far = solid.outline.map((point) => plus(point, solid.extrusion));
      return [
        solid.outline,
        far,
        ...solid.outline.map((point, index) => {
          const next = (index + 1) % solid.outline.length;
          return [point, solid.outline[next] ?? point, far[next] ?? point, far[index] ?? point];
        }),
      ];
    }
    case "bevel":
      return [
        solid.end,
        solid.base,
        ...solid.end.map((point, index) => {
          const next = (index + 1) % solid.end.length;
          return [
            point,
            solid.end[next] ?? point,
            solid.base[next] ?? point,
            solid.base[index] ?? point,
          ];
        }),
      ];
    case "wedge": {
      const [b0, b1, b2, b3] = solid.base;
      const [r0, r1] = solid.ridge;
      return [solid.base, [b0, b1, r0], [b1, b2, r1, r0], [b2, b3, r1], [b3, b0, r0, r1]];
    }
  }
}

/** Whether a convex solid holds a point, on its faces included. */
export function contains(solid: Solid, point: Point3): boolean {
  const all = solidPoints(solid);
  const middle = all
    .reduce<Point3>((sum, p) => plus(sum, p), [0, 0, 0])
    .map((value) => value / all.length);
  const center: Point3 = [middle[0] ?? 0, middle[1] ?? 0, middle[2] ?? 0];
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
