import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { bevel } from "../../../src/core/geometry/bevel";
import type { Point2 } from "../../../src/core/geometry/point";

describe("bevel", () => {
  it("joins the inset end face to the base, each on its plane", () => {
    const face: ReadonlyArray<Point2> = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    const result = bevel(face, face, ([y, z], x) => [x, y, z], -3, 1);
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
