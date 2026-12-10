import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Point3 } from "../../../src/core/geometry/point";
import type { Polygon } from "../../../src/ui/view3d/polygon";
import { difference } from "../../../src/ui/view3d/polygon";
import { newell } from "../../../src/ui/view3d/polygon";
import { ring } from "../../../src/ui/view3d/polygon";

const UP: Point3 = [0, 0, 1];

function square(x: number, y: number, size: number): Polygon {
  return [
    [x, y, 0],
    [x + size, y, 0],
    [x + size, y + size, 0],
    [x, y + size, 0],
  ];
}

function area(parts: ReadonlyArray<Polygon>): number {
  return parts.reduce((sum, part) => sum + newell(part)[2] / 2, 0);
}

describe("ring", () => {
  it("pairs each corner with the next, closing the loop", () => {
    expect(ring(square(0, 0, 1))).toEqual([
      [
        [0, 0, 0],
        [1, 0, 0],
      ],
      [
        [1, 0, 0],
        [1, 1, 0],
      ],
      [
        [1, 1, 0],
        [0, 1, 0],
      ],
      [
        [0, 1, 0],
        [0, 0, 0],
      ],
    ]);
  });
});

describe("newell", () => {
  it("points along the turn of the corners, twice the area long", () => {
    expect(newell(square(0, 0, 2))).toEqual([0, 0, 8]);
    expect(newell([...square(0, 0, 2)].reverse())).toEqual([0, 0, -8]);
  });
});

describe("difference", () => {
  it("cuts a hole's area out of a polygon, leaving convex parts", () => {
    const parts = difference(square(0, 0, 4), square(1, 1, 2), UP);
    expect(area(parts)).toBeCloseTo(12);
    for (const part of parts) {
      expect(newell(part)[2]).toBeGreaterThan(0);
    }
  });

  it("keeps what a partly overlapping hole leaves", () => {
    expect(area(difference(square(0, 0, 2), square(1, 0, 2), UP))).toBeCloseTo(2);
  });

  it("leaves nothing of a polygon the hole covers", () => {
    expect(difference(square(1, 1, 1), square(0, 0, 4), UP)).toEqual([]);
  });

  it("returns a polygon the hole only touches or misses whole", () => {
    const polygon = square(0, 0, 1);
    expect(difference(polygon, square(1, 0, 1), UP)).toEqual([polygon]);
    expect(difference(polygon, square(5, 5, 1), UP)).toEqual([polygon]);
  });

  it("returns a polygon whole when only the bounds overlap", () => {
    const polygon: Polygon = [
      [0, 0, 0],
      [2, 0, 0],
      [0, 2, 0],
    ];
    const hole: Polygon = [
      [2, 2, 0],
      [1.2, 2, 0],
      [2, 1.2, 0],
    ];
    expect(difference(polygon, hole, UP)).toEqual([polygon]);
  });

  it("passes over a hole's zero-length sides", () => {
    const hole: Polygon = [[1, 1, 0], ...square(1, 1, 2)];
    expect(area(difference(square(0, 0, 4), hole, UP))).toBeCloseTo(12);
  });
});
