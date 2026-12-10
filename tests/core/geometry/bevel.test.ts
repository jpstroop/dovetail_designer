import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { InsetPolygon } from "../../../src/core/geometry/bevel";
import { bevel } from "../../../src/core/geometry/bevel";
import { insetPolygon } from "../../../src/core/geometry/bevel";
import type { Point2 } from "../../../src/core/geometry/point";

function expectPoints(actual: ReadonlyArray<Point2>, expected: ReadonlyArray<Point2>): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach(([x, y], index) => {
    expect(x).toBeCloseTo(expected[index]?.[0] ?? Number.NaN, 9);
    expect(y).toBeCloseTo(expected[index]?.[1] ?? Number.NaN, 9);
  });
}

describe("insetPolygon", () => {
  it("moves every edge of a counterclockwise square inward", () => {
    const square: InsetPolygon = [
      [[0, 0], 1],
      [[10, 0], 1],
      [[10, 10], 1],
      [[0, 10], 1],
    ];
    expectPoints(insetPolygon(square), [
      [1, 1],
      [9, 1],
      [9, 9],
      [1, 9],
    ]);
  });

  it("moves every edge of a clockwise square inward", () => {
    const square: InsetPolygon = [
      [[0, 0], 1],
      [[0, 10], 1],
      [[10, 10], 1],
      [[10, 0], 1],
    ];
    expectPoints(insetPolygon(square), [
      [1, 1],
      [1, 9],
      [9, 9],
      [9, 1],
    ]);
  });

  it("moves each edge by its own distance", () => {
    const square: InsetPolygon = [
      [[0, 0], 1],
      [[10, 0], 0],
      [[10, 10], 2],
      [[0, 10], 0],
    ];
    expectPoints(insetPolygon(square), [
      [0, 1],
      [10, 1],
      [10, 8],
      [0, 8],
    ]);
  });

  it("keeps sloped edges parallel", () => {
    const trapezoid: InsetPolygon = [
      [[0, 0], 1],
      [[10, 0], 1],
      [[8, 10], 1],
      [[2, 10], 1],
    ];
    const [a, b, c, d] = insetPolygon(trapezoid);
    expect(a?.[1]).toBeCloseTo(1, 9);
    expect(c?.[1]).toBeCloseTo(9, 9);
    const slope = (p: Point2 | undefined, q: Point2 | undefined): number =>
      ((q?.[0] ?? 0) - (p?.[0] ?? 0)) / ((q?.[1] ?? 0) - (p?.[1] ?? 0));
    expect(slope(b, c)).toBeCloseTo(-0.2, 9);
    expect(slope(a, d)).toBeCloseTo(0.2, 9);
  });
});

describe("bevel", () => {
  it("joins the inset end face to the base, each on its plane", () => {
    const face: InsetPolygon = [
      [[0, 0], 1],
      [[10, 0], 1],
      [[10, 10], 1],
      [[0, 10], 1],
    ];
    const result = bevel(
      face,
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ],
      ([y, z], x) => [x, y, z],
      -3,
      -2,
    );
    expect(result.kind).toBe("bevel");
    expect(result.end[0]?.[0]).toBe(-3);
    expect(result.end[0]?.[1]).toBeCloseTo(1, 9);
    expect(result.base).toEqual([
      [-2, 0, 0],
      [-2, 10, 0],
      [-2, 10, 10],
      [-2, 0, 10],
    ]);
  });
});
