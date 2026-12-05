import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { halfTailCount } from "../../../src/core/joint/halfTails";
import { halfTails } from "../../../src/core/joint/halfTails";

describe("halfTails", () => {
  it("is none but for a mitered joint with half tails", () => {
    expect(halfTails({ type: "through" })).toEqual({ bottom: false, top: false });
    expect(halfTails({ type: "mitered", top: 10, bottom: 10 })).toEqual({
      bottom: false,
      top: false,
    });
    expect(halfTails({ type: "mitered", top: 10, miterStyle: "half_pin" })).toEqual({
      bottom: false,
      top: false,
    });
  });

  it("puts a half tail at each mitered edge", () => {
    expect(halfTails({ type: "mitered", top: 10, miterStyle: "half_tail" })).toEqual({
      bottom: false,
      top: true,
    });
    expect(halfTails({ type: "mitered", bottom: 10, miterStyle: "half_tail" })).toEqual({
      bottom: true,
      top: false,
    });
    expect(halfTails({ type: "mitered", top: 10, bottom: 5, miterStyle: "half_tail" })).toEqual({
      bottom: true,
      top: true,
    });
  });
});

describe("halfTails of a mitered half-blind joint", () => {
  it("runs a half tail to both edges with half tails, and to neither with half pins", () => {
    expect(halfTails({ type: "mitered_half_blind" })).toEqual({ bottom: true, top: true });
    expect(halfTails({ type: "mitered_half_blind", miterStyle: "half_pin", top: 10 })).toEqual({
      bottom: false,
      top: false,
    });
    expect(halfTails({ type: "half_blind", lap: 5 })).toEqual({ bottom: false, top: false });
  });
});

describe("halfTailCount", () => {
  it("counts the edges with half tails", () => {
    expect(halfTailCount({ bottom: false, top: false })).toBe(0);
    expect(halfTailCount({ bottom: true, top: false })).toBe(1);
    expect(halfTailCount({ bottom: true, top: true })).toBe(2);
  });
});
