import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { emptyReach } from "../../../src/core/drawing/figureBounds";
import { pathOf } from "../../../src/core/drawing/svgPath";
import { svgPoint } from "../../../src/core/drawing/svgPath";
import { tracedOutside } from "../../../src/core/drawing/svgPath";
import { tracedPath } from "../../../src/core/drawing/svgPath";

describe("svgPoint", () => {
  it("turns y down and shortens the numbers", () => {
    expect(svgPoint([1.23456, 2])).toEqual([1.2346, -2]);
  });
});

describe("pathOf", () => {
  it("draws through the points, closed or open", () => {
    const points = [
      [0, 0],
      [1, 2],
    ] as const;
    expect(pathOf(points, true)).toBe("M 0,0 L 1,-2 Z");
    expect(pathOf(points, false)).toBe("M 0,0 L 1,-2");
  });
});

describe("tracedPath", () => {
  it("draws the same path and widens the reach to every point drawn", () => {
    const reach = emptyReach();
    expect(
      tracedPath(
        [
          [0, 1],
          [3, -2],
        ],
        false,
        reach,
      ),
    ).toBe("M 0,-1 L 3,2");
    expect(reach).toEqual({ left: 0, top: -1, right: 3, bottom: 2 });
  });
});

describe("tracedOutside", () => {
  it("draws the parts of a line outside every room, and reaches only to what it draws", () => {
    const reach = emptyReach();
    const paths = tracedOutside(
      [
        [0, 1],
        [9, 1],
      ],
      [
        [
          [2, -2],
          [3.00004, 0],
        ],
        [
          [5, -2],
          [10, 0],
        ],
      ],
      reach,
    );
    expect(paths).toEqual(["M 0,-1 L 2,-1", "M 3,-1 L 5,-1"]);
    expect(reach).toEqual({ left: 0, top: -1, right: 5, bottom: -1 });
  });
});
