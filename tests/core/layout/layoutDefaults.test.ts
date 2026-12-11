import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { RandomLayout } from "../../../src/core/layout/layout";
import type { LayoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { endPinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { layoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { pinRange } from "../../../src/core/layout/layoutDefaults";
import { pinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { spacedTailCount } from "../../../src/core/layout/layoutDefaults";

const NONE: HalfTails = { bottom: false, top: false };
const DEFAULTS: LayoutDefaults = {
  tails: 5,
  pinWidth: 8,
  cutInset: 2.7,
  halfTails: NONE,
  miterEdges: undefined,
};
const INCH = CONFIG.inch;
const SPACING = CONFIG.tailSpacing;

describe("layoutDefaults", () => {
  it.each([
    [0.5 * SPACING, 1],
    [1.4 * SPACING, 1],
    [4 * SPACING, 4],
    [2.5 * SPACING, 2],
    [508, 13],
  ])("gives about one tail per 1 1⁄2″ of %f mm", (span, tails) => {
    expect(
      layoutDefaults({
        span,
        pinThickness: 19.05,
        cutInset: 0,
        halfTails: NONE,
        miterEdges: undefined,
      }).tails,
    ).toBe(tails);
  });

  it("gives at most 1000 tails", () => {
    expect(
      layoutDefaults({
        span: Number.MAX_VALUE,
        pinThickness: 19.05,
        cutInset: 0,
        halfTails: NONE,
        miterEdges: undefined,
      }).tails,
    ).toBe(1000);
  });

  it("makes pins half the pin board's thickness", () => {
    expect(
      layoutDefaults({
        span: 100,
        pinThickness: 19.05,
        cutInset: 19.05 / 7,
        halfTails: NONE,
        miterEdges: undefined,
      }),
    ).toEqual({
      tails: 3,
      pinWidth: 9.525,
      cutInset: 19.05 / 7,
      halfTails: NONE,
      miterEdges: undefined,
    });
  });

  it.each([
    [{ bottom: true, top: true }, 4.5 * SPACING, 4],
    [{ bottom: true, top: false }, 4.5 * SPACING, 4],
    [{ bottom: false, top: true }, 3.5 * SPACING, 3],
    [{ bottom: true, top: true }, 1.5 * SPACING, 1],
    [{ bottom: true, top: true }, 0.5 * SPACING, 1],
  ])("counts each of %o as half a tail in %f mm", (halfTails, span, tails) => {
    expect(
      layoutDefaults({ span, pinThickness: 19.05, cutInset: 0, halfTails, miterEdges: undefined }),
    ).toMatchObject({
      tails,
      halfTails,
    });
  });

  it("counts plain miters spaced like half tails as half a tail, and set ones by their width", () => {
    const both = { bottom: true, top: true };
    expect(
      layoutDefaults({
        span: 6 * INCH,
        pinThickness: 19.05,
        cutInset: 0,
        halfTails: both,
        miterEdges: { width: undefined },
      }),
    ).toMatchObject({
      tails: 3,
      miterEdges: { width: undefined },
    });
    expect(
      layoutDefaults({
        span: 6 * INCH,
        pinThickness: 19.05,
        cutInset: 0,
        halfTails: both,
        miterEdges: { width: 0.75 * INCH },
      }).tails,
    ).toBe(3);
    expect(
      layoutDefaults({
        span: 6 * INCH,
        pinThickness: 19.05,
        cutInset: 0,
        halfTails: both,
        miterEdges: { width: 0.25 * INCH },
      }).tails,
    ).toBe(4);
  });
});

describe("spacedTailCount", () => {
  it("takes the layout's own count, or the default", () => {
    expect(spacedTailCount({ type: "even", tails: 2 }, DEFAULTS)).toBe(2);
    expect(spacedTailCount({ type: "even" }, DEFAULTS)).toBe(5);
  });
});

describe("pinRange", () => {
  it("defaults to a quarter to three quarters of the pin board", () => {
    expect(pinRange({ type: "random" }, DEFAULTS)).toEqual({ low: 4, high: 12 });
  });

  it("keeps a given end and the other default", () => {
    expect(pinRange({ type: "random", pinWidthMax: 6 }, DEFAULTS)).toEqual({ low: 4, high: 6 });
    expect(pinRange({ type: "random", pinWidthMin: 10 }, DEFAULTS)).toEqual({ low: 10, high: 12 });
  });

  it("moves a default end to stay on its side of a given one", () => {
    expect(pinRange({ type: "random", pinWidthMin: 20 }, DEFAULTS)).toEqual({ low: 20, high: 20 });
    expect(pinRange({ type: "random", pinWidthMax: 3 }, DEFAULTS)).toEqual({ low: 3, high: 3 });
  });

  it("keeps both ends when both are given", () => {
    const layout: RandomLayout = { type: "random", pinWidthMin: 5, pinWidthMax: 7 };
    expect(pinRange(layout, DEFAULTS)).toEqual({ low: 5, high: 7 });
  });
});

describe("pinWidthOf", () => {
  it("defaults even and graduated pins to half the pin board", () => {
    expect(pinWidthOf({ type: "even" }, DEFAULTS)).toBe(8);
    expect(pinWidthOf({ type: "graduated", pinWidth: 6 }, DEFAULTS)).toBe(6);
  });

  it("takes the middle of a random range", () => {
    expect(pinWidthOf({ type: "random" }, DEFAULTS)).toBe(8);
  });
});

describe("end pins", () => {
  it("are half pins unless the layout says, or full width, or as given", () => {
    expect(endPinWidthOf({ type: "even", pinWidth: 10 }, DEFAULTS)).toBe(5);
    expect(endPinWidthOf({ type: "even", pinWidth: 10, endPins: "full" }, DEFAULTS)).toBe(10);
    expect(endPinWidthOf({ type: "even", endPins: "custom", endPinWidth: 3 }, DEFAULTS)).toBe(3);
  });
});
