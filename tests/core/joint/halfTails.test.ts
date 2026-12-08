import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { endPinsApply } from "../../../src/core/joint/halfTails";
import { halfTailCount } from "../../../src/core/joint/halfTails";
import { halfTails } from "../../../src/core/joint/halfTails";
import { miterEdgesOf } from "../../../src/core/joint/halfTails";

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
  it("runs a half tail beside each half-tail miter, and an end pin at every other end", () => {
    expect(halfTails({ type: "mitered_half_blind" })).toEqual({ bottom: false, top: false });
    expect(halfTails({ type: "mitered_half_blind", top: 10, topStyle: "half_tail" })).toEqual({
      bottom: false,
      top: true,
    });
    expect(
      halfTails({
        type: "mitered_half_blind",
        top: 10,
        bottom: 10,
        topStyle: "half_tail",
        bottomStyle: "half_tail",
      }),
    ).toEqual({ bottom: true, top: true });
    expect(halfTails({ type: "mitered_half_blind", bottom: 10 })).toEqual({
      bottom: false,
      top: false,
    });
    expect(endPinsApply({ type: "mitered_half_blind" })).toBe(true);
    expect(halfTails({ type: "half_blind", lap: 5 })).toEqual({ bottom: false, top: false });
    expect(halfTails({ type: "secret_mitered", lap: 5 })).toEqual({ bottom: true, top: true });
  });
});

describe("halfTailCount", () => {
  it("counts the edges with half tails", () => {
    expect(halfTailCount({ bottom: false, top: false })).toBe(0);
    expect(halfTailCount({ bottom: true, top: false })).toBe(1);
    expect(halfTailCount({ bottom: true, top: true })).toBe(2);
  });
});

describe("endPinsApply", () => {
  it("applies unless both edges end in half tails or a secret mitered joint's miters", () => {
    expect(endPinsApply({ type: "through" })).toBe(true);
    expect(endPinsApply({ type: "mitered", top: 10, miterStyle: "half_tail" })).toBe(true);
    expect(endPinsApply({ type: "mitered_half_blind" })).toBe(true);
    expect(
      endPinsApply({
        type: "mitered_half_blind",
        top: 10,
        bottom: 10,
        topStyle: "half_tail",
        bottomStyle: "half_tail",
      }),
    ).toBe(false);
    expect(endPinsApply({ type: "secret_mitered", lap: 5 })).toBe(false);
  });
});

describe("miterEdgesOf", () => {
  it("gives a secret mitered joint plain miters at its edges, set or spaced like half tails", () => {
    expect(miterEdgesOf({ type: "secret_mitered", lap: 5 })).toEqual({ width: undefined });
    expect(miterEdgesOf({ type: "secret_mitered", lap: 5, edge: 9 })).toEqual({ width: 9 });
    expect(miterEdgesOf({ type: "mitered_half_blind" })).toBeUndefined();
  });
});
