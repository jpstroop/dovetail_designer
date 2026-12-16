import type { Point2 } from "./point";
import { along } from "./vector";
import { ring } from "./vector";

interface OffsetLine {
  readonly point: Point2;
  readonly direction: Point2;
}

function offsetLine([from, to]: readonly [Point2, Point2], offset: number): OffsetLine {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length;
  const dy = (to[1] - from[1]) / length;
  return { point: along(from, [-dy, dx], offset), direction: [dx, dy] };
}

function meeting([a, b]: readonly [OffsetLine, OffsetLine]): Point2 {
  const [ax, ay] = a.point;
  const [adx, ady] = a.direction;
  const [bx, by] = b.point;
  const [bdx, bdy] = b.direction;
  const t = ((bx - ax) * bdy - (by - ay) * bdx) / (adx * bdy - ady * bdx);
  return along(a.point, a.direction, t);
}

/**
 * The polygon with each edge moved inward by `inset`, vertex for vertex. The polygon must be
 * convex, without parallel adjacent edges.
 */
export function insetPolygon(polygon: ReadonlyArray<Point2>, inset: number): ReadonlyArray<Point2> {
  const edges = ring(polygon);
  const area = edges.reduce((sum, [[x, y], [nextX, nextY]]) => sum + x * nextY - nextX * y, 0);
  const offset = area > 0 ? inset : -inset;
  const corners = ring(edges.map((edge) => offsetLine(edge, offset))).map(meeting);
  return [...corners.slice(-1), ...corners.slice(0, -1)];
}
