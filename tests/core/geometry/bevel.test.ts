import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { bevel } from "../../../src/core/geometry/bevel";
import type { InsetPolygon } from "../../../src/core/geometry/insetPolygon";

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
