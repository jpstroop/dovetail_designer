import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { RandomLayout } from "../../../src/core/layout/layout";
import type { LayoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { defaultEndPins } from "../../../src/core/layout/layoutDefaults";
import { endPinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { endPinsOf } from "../../../src/core/layout/layoutDefaults";
import { layoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { minGapOf } from "../../../src/core/layout/layoutDefaults";
import { pinRange } from "../../../src/core/layout/layoutDefaults";
import { pinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { tailCount } from "../../../src/core/layout/layoutDefaults";

const NONE: HalfTails = { bottom: false, top: false };
const DEFAULTS: LayoutDefaults = {
  tails: 5,
  pinWidth: 8,
  londonPinWidth: 6.5,
  cutInset: 2.7,
  units: "mm",
  halfTails: NONE,
  endMiter: false,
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
    expect(layoutDefaults(span, 19.05, 0, "in", NONE, false, undefined).tails).toBe(tails);
  });

  it("makes pins half the pin board's thickness", () => {
    expect(layoutDefaults(100, 19.05, 19.05 / 7, "mm", NONE, false, undefined)).toEqual({
      tails: 3,
      pinWidth: 9.525,
      londonPinWidth: 6.5,
      cutInset: 19.05 / 7,
      units: "mm",
      halfTails: NONE,
      endMiter: false,
      miterEdges: undefined,
    });
  });

  it.each([
    [0.75, 7, "in", 0.25 * INCH],
    [0.5, 7, "in", 0.1875 * INCH],
    [0.75, 8, "in", 0.21875 * INCH],
    [0.5, 4, "in", 0.28125 * INCH],
    [0.75, 7, "mm", 6.5],
    [0.5, 7, "mm", 4.5],
  ] as const)(
    "makes London pins on a %f″ pin board at 1:%i in %s the narrowest that leaves 1⁄32″",
    (thickness, slope, units, width) => {
      const cutInset = (thickness * INCH) / slope;
      expect(
        layoutDefaults(100, thickness * INCH, cutInset, units, NONE, false, undefined)
          .londonPinWidth,
      ).toBeCloseTo(width, 9);
    },
  );

  it.each([
    [0.75, 8, "in", 0.1875 * INCH],
    [0.75, 7, "in", 0.21875 * INCH],
    [0.5, 6, "in", 0.1875 * INCH],
    [0.75, 8, "mm", 5],
  ] as const)(
    "makes London pins on a %f″ pin board at 1:%i in %s come to a point when the tails end in a miter",
    (thickness, slope, units, width) => {
      const cutInset = (thickness * INCH) / slope;
      expect(
        layoutDefaults(100, thickness * INCH, cutInset, units, NONE, true, undefined)
          .londonPinWidth,
      ).toBeCloseTo(width, 9);
    },
  );

  it.each([
    [{ bottom: true, top: true }, 4.5 * SPACING, 4],
    [{ bottom: true, top: false }, 4.5 * SPACING, 4],
    [{ bottom: false, top: true }, 3.5 * SPACING, 3],
    [{ bottom: true, top: true }, 1.5 * SPACING, 1],
    [{ bottom: true, top: true }, 0.5 * SPACING, 1],
  ])("counts each of %o as half a tail in %f mm", (halfTails, span, tails) => {
    expect(layoutDefaults(span, 19.05, 0, "in", halfTails, false, undefined)).toMatchObject({
      tails,
      halfTails,
    });
  });

  it("counts plain miters spaced like half tails as half a tail, and set ones by their width", () => {
    const both = { bottom: true, top: true };
    expect(
      layoutDefaults(6 * INCH, 19.05, 0, "in", both, false, { width: undefined }),
    ).toMatchObject({ tails: 3, miterEdges: { width: undefined } });
    expect(
      layoutDefaults(6 * INCH, 19.05, 0, "in", both, false, { width: 0.75 * INCH }).tails,
    ).toBe(3);
    expect(
      layoutDefaults(6 * INCH, 19.05, 0, "in", both, false, { width: 0.25 * INCH }).tails,
    ).toBe(4);
  });
});

describe("tailCount", () => {
  it("takes the layout's own count, or the default", () => {
    expect(tailCount({ type: "even", tails: 2 }, DEFAULTS)).toBe(2);
    expect(tailCount({ type: "even" }, DEFAULTS)).toBe(5);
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

  it("defaults London pins to the narrowest that leaves 1⁄32″", () => {
    expect(pinWidthOf({ type: "london" }, DEFAULTS)).toBe(6.5);
    expect(pinWidthOf({ type: "london", pinWidth: 4 }, DEFAULTS)).toBe(4);
  });

  it("takes the middle of a random range", () => {
    expect(pinWidthOf({ type: "random" }, DEFAULTS)).toBe(8);
  });
});

describe("minGapOf", () => {
  it("leaves 1⁄32″ for London pins and 1⁄16″ for the rest", () => {
    expect(minGapOf("london", false)).toBe(INCH / 32);
    expect(minGapOf("even", false)).toBe(INCH / 16);
    expect(minGapOf("custom", false)).toBe(INCH / 16);
  });

  it("leaves nothing when the tails end in a miter", () => {
    expect(minGapOf("london", true)).toBe(0);
    expect(minGapOf("even", true)).toBe(0);
  });
});

describe("end pins", () => {
  it("are half pins but for London layouts", () => {
    expect(defaultEndPins("even")).toBe("half");
    expect(defaultEndPins("london")).toBe("full");
    expect(endPinsOf({ type: "london", endPins: "half" })).toBe("half");
  });

  it("are half or full width, or as given", () => {
    expect(endPinWidthOf({ type: "even", pinWidth: 10 }, DEFAULTS)).toBe(5);
    expect(endPinWidthOf({ type: "even", pinWidth: 10, endPins: "full" }, DEFAULTS)).toBe(10);
    expect(endPinWidthOf({ type: "even", endPins: "full", endPinWidth: 3 }, DEFAULTS)).toBe(3);
  });
});
