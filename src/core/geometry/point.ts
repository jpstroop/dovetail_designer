/** A point in a plane. */
export type Point2 = readonly [number, number];

/** A point in space. */
export type Point3 = readonly [number, number, number];

/** A pair of edges along one axis, lower first. */
export type Span = readonly [number, number];

/** A four-sided outline in a plane. */
export type Quad = readonly [Point2, Point2, Point2, Point2];

/** A rectangle from its ranges along the plane's two axes, counterclockwise from the lowest corner. */
export function rectangle(u: Span, v: Span): Quad {
  return [
    [u[0], v[0]],
    [u[1], v[0]],
    [u[1], v[1]],
    [u[0], v[1]],
  ];
}
