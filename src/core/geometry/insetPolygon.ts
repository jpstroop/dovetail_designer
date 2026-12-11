import type { Point2 } from "./point";
import { along } from "./vector";
import { ring } from "./vector";

/** A polygon's vertex and how far inward the edge from it to the next vertex moves. */
export type InsetVertex = readonly [Point2, number];

/** A convex polygon whose edges move inward by their own distances, as its vertices. */
export type InsetPolygon = readonly [InsetVertex, ...ReadonlyArray<InsetVertex>];

interface OffsetLine {
  readonly point: Point2;
  readonly direction: Point2;
}

function offsetLine(
  [[from, inset], [to]]: readonly [InsetVertex, InsetVertex],
  turn: number,
): OffsetLine {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length;
  const dy = (to[1] - from[1]) / length;
  return { point: along(from, [-dy, dx], turn * inset), direction: [dx, dy] };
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
 * The polygon with each edge moved inward by its own distance, vertex for vertex. The polygon must
 * be convex, without parallel adjacent edges.
 */
export function insetPolygon(polygon: InsetPolygon): ReadonlyArray<Point2> {
  const edges = ring(polygon);
  const area = edges.reduce((sum, [[[x, y]], [[nextX, nextY]]]) => sum + x * nextY - nextX * y, 0);
  const turn = area > 0 ? 1 : -1;
  const corners = ring(edges.map((edge) => offsetLine(edge, turn))).map(meeting);
  return [...corners.slice(-1), ...corners.slice(0, -1)];
}
