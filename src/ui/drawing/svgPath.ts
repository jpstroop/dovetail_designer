import type { Point2 } from "../../core/geometry/point";
import type { Reach } from "./figureBounds";
import { widen } from "./figureBounds";
import { shortNumber } from "./shortNumber";

/** A point of the drawing as SVG draws it: y down, and short enough to write. */
export function svgPoint([u, v]: Point2): Point2 {
  return [shortNumber(u), shortNumber(-v)];
}

function pathText(points: ReadonlyArray<Point2>, closed: boolean): string {
  return `M ${points.map(([x, y]) => `${x},${y}`).join(" L ")}${closed ? " Z" : ""}`;
}

/** SVG path data through the drawing's points, closed or left open. */
export function pathOf(points: ReadonlyArray<Point2>, closed: boolean): string {
  return pathText(points.map(svgPoint), closed);
}

/** The same path data as {@link pathOf}, widening `reach` to take in every point drawn. */
export function tracedPath(points: ReadonlyArray<Point2>, closed: boolean, reach: Reach): string {
  const shown = points.map(svgPoint);
  for (const point of shown) {
    widen(reach, point);
  }
  return pathText(shown, closed);
}
