import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { acrossY } from "../../../src/core/geometry/lift";
import { alongX } from "../../../src/core/geometry/lift";
import { alongZ } from "../../../src/core/geometry/lift";

describe("alongX", () => {
  it("places a section's point at a depth across the tail board", () => {
    expect(alongX([3, 4], 7)).toEqual([7, 3, 4]);
  });
});

describe("acrossY", () => {
  it("places an outline's point at a depth across the pin board", () => {
    expect(acrossY([3, 4], 7)).toEqual([3, 7, 4]);
  });
});

describe("alongZ", () => {
  it("places an outline's point at a height across the joint", () => {
    expect(alongZ([3, 4], 7)).toEqual([3, 4, 7]);
  });
});
