import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Quad } from "../../../src/core/geometry/point";
import { alongX } from "../../../src/core/geometry/miterWedge";
import { pinSideWedge } from "../../../src/core/geometry/miterWedge";
import { tailSideWedge } from "../../../src/core/geometry/miterWedge";

const SECTION: Quad = [
  [20, 0],
  [20, 10],
  [5, 12],
  [5, 0],
];

describe("alongX", () => {
  it("places a section's point at a depth across the tail board", () => {
    expect(alongX([3, 4], 7)).toEqual([7, 3, 4]);
  });
});

describe("tailSideWedge", () => {
  it("rests on the baseline and tapers to the section's end on the miter", () => {
    expect(tailSideWedge(SECTION, 5, 20)).toEqual({
      kind: "wedge",
      base: [
        [5, 20, 0],
        [20, 20, 0],
        [20, 20, 10],
        [5, 20, 10],
      ],
      ridge: [
        [5, 5, 0],
        [5, 5, 12],
      ],
    });
  });
});

describe("pinSideWedge", () => {
  it("rests on the section's end and tapers to the baseline on the miter", () => {
    expect(pinSideWedge(SECTION, 5, 20)).toEqual({
      kind: "wedge",
      base: [
        [5, 5, 0],
        [20, 5, 0],
        [20, 5, 12],
        [5, 5, 12],
      ],
      ridge: [
        [20, 20, 0],
        [20, 20, 10],
      ],
    });
  });
});
