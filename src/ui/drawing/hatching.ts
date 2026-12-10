import type { Point2 } from "../../core/geometry/point";

/** Space between hatching lines, in millimeters, the same on screen and in print. */
export const HATCH_SPACING = 1.5;

/** Space between the rows of a stipple's dots and between the dots in a row, in millimeters. */
export const DOT_SPACING = 1.2;

/** The least distance from a dot's center to the outline, in millimeters. */
export const DOT_CLEARANCE = DOT_SPACING / 4;

type Edge = readonly [Point2, Point2];

function edgesOf(face: ReadonlyArray<Point2>): ReadonlyArray<Edge> {
  const [head, ...rest] = face;
  if (head === undefined) {
    return [];
  }
  const edges: Array<Edge> = [];
  let from = head;
  for (const to of [...rest, head]) {
    edges.push([from, to]);
    from = to;
  }
  return edges;
}

function crossing([from, to]: Edge, level: number): ReadonlyArray<number> {
  const a = from[0] - from[1] - level;
  const b = to[0] - to[1] - level;
  if (a * b > 0 || a === b) {
    return [];
  }
  const t = a / (a - b);
  return [from[0] + from[1] + (to[0] + to[1] - from[0] - from[1]) * t];
}

/**
 * Lines at 45°, {@link HATCH_SPACING} apart, across a convex face: each line as its two ends,
 * clipped to the face's outline. A line that only touches a corner is left out.
 */
export function hatchLines(face: ReadonlyArray<Point2>): ReadonlyArray<readonly [Point2, Point2]> {
  const edges = edgesOf(face);
  const levels = face.map(([u, v]) => u - v);
  const high = Math.max(...levels);
  const lines: Array<readonly [Point2, Point2]> = [];
  const first = Math.ceil(Math.min(...levels) / HATCH_SPACING);
  for (let step = first; step * HATCH_SPACING <= high; step += 1) {
    const level = step * HATCH_SPACING;
    const along = edges.flatMap((edge) => crossing(edge, level));
    const start = Math.min(...along);
    const end = Math.max(...along);
    if (end - start <= 0) {
      continue;
    }
    lines.push([
      [(start + level) / 2, (start - level) / 2],
      [(end + level) / 2, (end - level) / 2],
    ]);
  }
  return lines;
}

function distance([u, v]: Point2, [from, to]: Edge): number {
  const du = to[0] - from[0];
  const dv = to[1] - from[1];
  const length = du * du + dv * dv;
  const t =
    length === 0 ? 0 : Math.min(1, Math.max(0, ((u - from[0]) * du + (v - from[1]) * dv) / length));
  return Math.hypot(u - from[0] - t * du, v - from[1] - t * dv);
}

function inside(edges: ReadonlyArray<Edge>, point: Point2): boolean {
  const [u, v] = point;
  let crossings = 0;
  for (const edge of edges) {
    const [from, to] = edge;
    if (distance(point, edge) < DOT_CLEARANCE) {
      return false;
    }
    if (from[1] > v !== to[1] > v) {
      const at = from[0] + ((v - from[1]) * (to[0] - from[0])) / (to[1] - from[1]);
      if (u < at) {
        crossings += 1;
      }
    }
  }
  return crossings % 2 === 1;
}

/**
 * Dots {@link DOT_SPACING} apart in staggered rows across a face of any shape, each row offset by
 * half a spacing from the one below. The rows and dots sit on a grid fixed to the drawing, so a
 * face's dots stay put as it changes, and a dot closer than {@link DOT_CLEARANCE} to the outline is
 * left out.
 */
export function stippleDots(face: ReadonlyArray<Point2>): ReadonlyArray<Point2> {
  const edges = edgesOf(face);
  const us = face.map(([u]) => u);
  const vs = face.map(([, v]) => v);
  const dots: Array<Point2> = [];
  const top = Math.max(...vs);
  const left = Math.min(...us);
  const right = Math.max(...us);
  for (let row = Math.ceil(Math.min(...vs) / DOT_SPACING); row * DOT_SPACING <= top; row += 1) {
    const shift = row % 2 === 0 ? 0 : DOT_SPACING / 2;
    const first = Math.ceil((left - shift) / DOT_SPACING);
    for (let column = first; column * DOT_SPACING + shift <= right; column += 1) {
      const dot: Point2 = [column * DOT_SPACING + shift, row * DOT_SPACING];
      if (inside(edges, dot)) {
        dots.push(dot);
      }
    }
  }
  return dots;
}
