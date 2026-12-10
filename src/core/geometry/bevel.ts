import type { Point2 } from "./point";
import type { Point3 } from "./point";
import type { Bevel } from "./solid";

/** Places a point of a plane polygon in space, on the plane at `at` along the polygon's normal. */
export type Lift = (point: Point2, at: number) => Point3;

/** A polygon's vertex and how far inward the edge from it to the next vertex moves. */
export type InsetVertex = readonly [Point2, number];

/** A convex polygon whose edges move inward by their own distances, as its vertices. */
export type InsetPolygon = readonly [InsetVertex, ...ReadonlyArray<InsetVertex>];

type Around<T> = readonly [T, T, T];

function around<T>(items: readonly [T, ...ReadonlyArray<T>]): ReadonlyArray<Around<T>> {
  const [first] = items;
  let previous = items.reduce((_, item) => item, first);
  return items.map((item, index) => {
    const triple: Around<T> = [previous, item, items[index + 1] ?? first];
    previous = item;
    return triple;
  });
}

interface OffsetLine {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

function offsetLine(from: Point2, to: Point2, inset: number, turn: number): OffsetLine {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length;
  const dy = (to[1] - from[1]) / length;
  return { x: from[0] - turn * dy * inset, y: from[1] + turn * dx * inset, dx, dy };
}

/**
 * The polygon with each edge moved inward by its own distance, vertex for vertex. The polygon must
 * be convex, without parallel adjacent edges.
 */
export function insetPolygon(polygon: InsetPolygon): ReadonlyArray<Point2> {
  const triples = around(polygon);
  const area = triples.reduce(
    (sum, [, [[x, y]], [[nextX, nextY]]]) => sum + x * nextY - nextX * y,
    0,
  );
  const turn = area > 0 ? 1 : -1;
  return triples.map(([[before, beforeInset], [point, inset], [after]]): Point2 => {
    const a = offsetLine(before, point, beforeInset, turn);
    const b = offsetLine(point, after, inset, turn);
    const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / (a.dx * b.dy - a.dy * b.dx);
    return [a.x + t * a.dx, a.y + t * a.dy];
  });
}

/**
 * The chamfered end of a piece: the end face on the plane at `endAt`, its edges moved inward,
 * joined vertex for vertex to `baseFace` on the plane at `baseAt`, the chamfer's depth.
 */
export function bevel(
  endFace: InsetPolygon,
  baseFace: ReadonlyArray<Point2>,
  lift: Lift,
  endAt: number,
  baseAt: number,
): Bevel {
  return {
    kind: "bevel",
    end: insetPolygon(endFace).map((point) => lift(point, endAt)),
    base: baseFace.map((point) => lift(point, baseAt)),
  };
}
