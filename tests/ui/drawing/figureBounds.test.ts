import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { boxOf } from "../../../src/ui/drawing/figureBounds";
import { emptyReach } from "../../../src/ui/drawing/figureBounds";
import { extent } from "../../../src/ui/drawing/figureBounds";
import { viewBoxOf } from "../../../src/ui/drawing/figureBounds";
import { widen } from "../../../src/ui/drawing/figureBounds";
import { UI } from "../../../src/ui/uiConfig";

describe("widen", () => {
  it("grows an empty reach to the points it takes in", () => {
    const reach = emptyReach();
    widen(reach, [2, -1]);
    widen(reach, [-3, 4]);
    expect(reach).toEqual({ left: -3, top: -1, right: 2, bottom: 4 });
  });
});

describe("extent", () => {
  it("gives the lowest and highest corners, padded all around", () => {
    expect(
      extent(
        [
          [1, 5],
          [3, 2],
        ],
        1,
      ),
    ).toEqual([
      [0, 1],
      [4, 6],
    ]);
  });
});

describe("boxOf", () => {
  it("keeps a margin around the reach", () => {
    const margin = UI.figure.margin;
    expect(boxOf({ left: 0, top: -2, right: 10, bottom: 3 })).toEqual({
      x: -margin,
      y: -2 - margin,
      width: 10 + 2 * margin,
      height: 5 + 2 * margin,
    });
  });
});

describe("viewBoxOf", () => {
  it("writes a box as an SVG view box", () => {
    expect(viewBoxOf({ x: -1, y: 2, width: 30, height: 40 })).toBe("-1 2 30 40");
  });
});
