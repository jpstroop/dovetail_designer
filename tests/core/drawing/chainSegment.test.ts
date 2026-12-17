import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Segment } from "../../../src/core/drawing/chainSegment";
import { segmentsOf } from "../../../src/core/drawing/chainSegment";
import { sideOf } from "../../../src/core/drawing/chainSegment";
import { anchorOf } from "../../../src/core/drawing/chainSegment";

describe("segmentsOf", () => {
  it("runs from each edge to the next, placed and written by the given functions", () => {
    const segments = segmentsOf(
      [1, 3, 7],
      (v) => [2, v],
      (low, high) => `${low}-${high}`,
    );
    expect(segments).toEqual([
      { start: [2, 1], end: [2, 3], middle: 2, length: 2, size: "1-3" },
      { start: [2, 3], end: [2, 7], middle: 5, length: 4, size: "3-7" },
    ]);
    expect(segmentsOf([4], (v) => [0, v], String)).toEqual([]);
  });
});

describe("sideOf", () => {
  const up: Segment = { start: [0, 0], end: [0, 2], middle: 1, length: 2, size: "2" };
  const across: Segment = { start: [0, 0], end: [2, 0], middle: 1, length: 2, size: "2" };

  it("moves out to the right of a segment for a positive offset, and to the left otherwise", () => {
    expect(sideOf(up, 3)).toEqual({
      along: [0, 1],
      out: [1, -0],
      middle: [0, 1],
      anchor: "start",
    });
    expect(sideOf(up, -3).anchor).toBe("end");
  });

  it("anchors in the middle when moving out up or down the drawing", () => {
    expect(sideOf(across, 3).anchor).toBe("middle");
  });
});

describe("anchorOf", () => {
  it("starts text going right, ends it going left, and centers it going up or down", () => {
    expect(anchorOf([1, 0])).toBe("start");
    expect(anchorOf([-1, 0])).toBe("end");
    expect(anchorOf([0, 1])).toBe("middle");
  });
});
