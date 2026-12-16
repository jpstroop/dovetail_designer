import type { Point2 } from "../geometry/point";
import { CONFIG } from "../config";
import { shortNumber } from "./shortNumber";

/** A rectangle of the figure, in millimeters, y down. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The running bounds of what a figure draws, widened point by point as it is drawn. */
export interface Reach {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const MARGIN = CONFIG.figure.margin;

/** Bounds that hold nothing yet, which any point widens to itself. */
export function emptyReach(): Reach {
  return { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
}

/** Widens a reach, in place, to take in a point. */
export function widen(reach: Reach, [x, y]: Point2): void {
  reach.left = Math.min(reach.left, x);
  reach.top = Math.min(reach.top, y);
  reach.right = Math.max(reach.right, x);
  reach.bottom = Math.max(reach.bottom, y);
}

/** The bounds of the points. */
export function reachOf(points: ReadonlyArray<Point2>): Reach {
  const reach = emptyReach();
  for (const point of points) {
    widen(reach, point);
  }
  return reach;
}

function padded({ left, top, right, bottom }: Reach, pad: number): readonly [Point2, Point2] {
  return [
    [left - pad, top - pad],
    [right + pad, bottom + pad],
  ];
}

/** The lowest and highest corners of the points' bounds, `pad` farther out all around. */
export function extent(points: ReadonlyArray<Point2>, pad: number): readonly [Point2, Point2] {
  return padded(reachOf(points), pad);
}

/** The box around a reach, `CONFIG.figure.margin` farther out all around. */
export function boxOf(reach: Reach): Box {
  const [[x, y], [right, bottom]] = padded(reach, MARGIN);
  return {
    x: shortNumber(x),
    y: shortNumber(y),
    width: shortNumber(right - x),
    height: shortNumber(bottom - y),
  };
}

/** A box as an SVG view box. */
export function viewBoxOf(box: Box): string {
  return `${box.x} ${box.y} ${box.width} ${box.height}`;
}
