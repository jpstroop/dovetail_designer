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
import { pinRange } from "../../../src/core/layout/layoutDefaults";
import { pinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { tailCount } from "../../../src/core/layout/layoutDefaults";

const NONE: HalfTails = { bottom: false, top: false };
const DEFAULTS: LayoutDefaults = { tails: 5, pinWidth: 8, units: "mm", halfTails: NONE };
const SPACING = CONFIG.tailSpacing;

describe("layoutDefaults", () => {
  it.each([
    [0.5 * SPACING, 1],
    [1.4 * SPACING, 1],
    [4 * SPACING, 4],
    [2.5 * SPACING, 2],
    [508, 13],
  ])("gives about one tail per 1 1⁄2″ of %f mm", (span, tails) => {
    expect(layoutDefaults(span, 19.05, "in", NONE).tails).toBe(tails);
  });

  it("makes pins half the pin board's thickness", () => {
    expect(layoutDefaults(100, 19.05, "mm", NONE)).toEqual({
      tails: 3,
      pinWidth: 9.525,
      units: "mm",
      halfTails: NONE,
    });
  });

  it.each([
    [{ bottom: true, top: true }, 4.5 * SPACING, 4],
    [{ bottom: true, top: false }, 4.5 * SPACING, 4],
    [{ bottom: false, top: true }, 3.5 * SPACING, 3],
    [{ bottom: true, top: true }, 1.5 * SPACING, 1],
    [{ bottom: true, top: true }, 0.5 * SPACING, 1],
  ])("counts each of %o as half a tail in %f mm", (halfTails, span, tails) => {
    expect(layoutDefaults(span, 19.05, "in", halfTails)).toMatchObject({ tails, halfTails });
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

  it("defaults London pins to a quarter inch", () => {
    expect(pinWidthOf({ type: "london" }, DEFAULTS)).toBe(6.35);
    expect(pinWidthOf({ type: "london", pinWidth: 4 }, DEFAULTS)).toBe(4);
  });

  it("takes the middle of a random range", () => {
    expect(pinWidthOf({ type: "random" }, DEFAULTS)).toBe(8);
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
