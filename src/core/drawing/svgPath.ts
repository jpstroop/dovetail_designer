import type { Line } from "../geometry/lineOutside";
import type { Room } from "../geometry/lineOutside";
import { lineOutside } from "../geometry/lineOutside";
import type { Point2 } from "../geometry/point";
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

function traced(shown: ReadonlyArray<Point2>, closed: boolean, reach: Reach): string {
  for (const point of shown) {
    widen(reach, point);
  }
  return pathText(shown, closed);
}

/** The same path data as {@link pathOf}, widening `reach` to take in every point drawn. */
export function tracedPath(points: ReadonlyArray<Point2>, closed: boolean, reach: Reach): string {
  return traced(points.map(svgPoint), closed, reach);
}

/**
 * Path data for each part of a line outside `rooms`, which are in SVG coordinates, widening `reach`
 * to take in the parts drawn.
 */
export function tracedOutside(
  [from, to]: Line,
  rooms: ReadonlyArray<Room>,
  reach: Reach,
): ReadonlyArray<string> {
  const whole: ReadonlyArray<Line> = [[svgPoint(from), svgPoint(to)]];
  return rooms
    .reduce((parts, room) => parts.flatMap((part) => lineOutside(part, room)), whole)
    .map((part) =>
      traced(
        part.map(([x, y]): Point2 => [shortNumber(x), shortNumber(y)]),
        false,
        reach,
      ),
    );
}
