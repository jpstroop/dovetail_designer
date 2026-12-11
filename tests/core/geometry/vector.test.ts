import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Point2 } from "../../../src/core/geometry/point";
import { along } from "../../../src/core/geometry/vector";
import { centroid } from "../../../src/core/geometry/vector";
import { cross } from "../../../src/core/geometry/vector";
import { dot } from "../../../src/core/geometry/vector";
import { minus } from "../../../src/core/geometry/vector";
import { plus } from "../../../src/core/geometry/vector";
import { ring } from "../../../src/core/geometry/vector";
import { scale } from "../../../src/core/geometry/vector";

describe("plus, minus and scale", () => {
  it("work component by component", () => {
    expect(plus([1, 2, 3], [10, 20, 30])).toEqual([11, 22, 33]);
    expect(minus([1, 2, 3], [10, 20, 30])).toEqual([-9, -18, -27]);
    expect(scale([1, -2, 3], 2)).toEqual([2, -4, 6]);
  });
});

describe("dot and cross", () => {
  it("multiply two vectors", () => {
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(cross([0, 1, 0], [1, 0, 0])).toEqual([0, 0, -1]);
    expect(cross([1, 2, 3], [4, 5, 6])).toEqual([-3, 6, -3]);
  });
});

describe("centroid", () => {
  it("averages the points", () => {
    expect(
      centroid([
        [0, 0, 0],
        [4, 0, 2],
        [2, 6, 1],
      ]),
    ).toEqual([2, 2, 1]);
  });
});

describe("along", () => {
  it("moves a point along a direction by a distance", () => {
    expect(along([1, 2], [0.5, -1], 4)).toEqual([3, -2]);
  });
});

describe("ring", () => {
  it("pairs each item with the next, closing the loop", () => {
    const square: ReadonlyArray<Point2> = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    expect(ring(square)).toEqual([
      [
        [0, 0],
        [1, 0],
      ],
      [
        [1, 0],
        [1, 1],
      ],
      [
        [1, 1],
        [0, 1],
      ],
      [
        [0, 1],
        [0, 0],
      ],
    ]);
  });

  it("pairs a single item with itself, and nothing with nothing", () => {
    const point: Point2 = [3, 4];
    expect(ring([point])).toEqual([[point, point]]);
    expect(ring([])).toEqual([]);
  });
});
