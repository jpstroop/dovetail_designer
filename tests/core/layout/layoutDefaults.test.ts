import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { RandomLayout } from "../../../src/core/layout/layout";
import type { LayoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { endPinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { layoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { narrowestPin } from "../../../src/core/layout/layoutDefaults";
import { pinRange } from "../../../src/core/layout/layoutDefaults";
import { pinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { randomEndPins } from "../../../src/core/layout/layoutDefaults";
import { spacedTailCount } from "../../../src/core/layout/layoutDefaults";

const NONE: HalfTails = { bottom: false, top: false };
const DEFAULTS: LayoutDefaults = {
  span: 100,
  width: 100,
  spanStart: 0,
  inset: 1,
  units: "mm",
  tails: 5,
  pinWidth: 8,
  cutInset: 1,
  halfTails: NONE,
  miterEdges: undefined,
  endPins: "half",
};
const BOARD = { width: 1, spanStart: 0, inset: 0, units: "in", endPins: "half" } as const;
const INCH = CONFIG.inch;
const GAP = CONFIG.minGap;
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
        ...BOARD,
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
        ...BOARD,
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
        ...BOARD,
        span: 100,
        pinThickness: 19.05,
        cutInset: 19.05 / 7,
        halfTails: NONE,
        miterEdges: undefined,
      }),
    ).toEqual({
      ...BOARD,
      span: 100,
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
      layoutDefaults({
        ...BOARD,
        span,
        pinThickness: 19.05,
        cutInset: 0,
        halfTails,
        miterEdges: undefined,
      }),
    ).toMatchObject({
      tails,
      halfTails,
    });
  });

  it("counts plain miters spaced like half tails as half a tail, and set ones by their width", () => {
    const both = { bottom: true, top: true };
    expect(
      layoutDefaults({
        ...BOARD,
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
        ...BOARD,
        span: 6 * INCH,
        pinThickness: 19.05,
        cutInset: 0,
        halfTails: both,
        miterEdges: { width: 0.75 * INCH },
      }).tails,
    ).toBe(3);
    expect(
      layoutDefaults({
        ...BOARD,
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
    const shallow = { ...DEFAULTS, cutInset: 0.25 };
    expect(pinRange({ type: "random", samePins: false }, shallow)).toEqual({ low: 4, high: 12 });
  });

  it("defaults the narrowest pin to one that keeps 1⁄8″ or 3 mm at the end of the tail board", () => {
    expect(pinRange({ type: "random", samePins: false }, DEFAULTS)).toEqual({ low: 5, high: 12 });
    const inch = { ...DEFAULTS, units: "in", cutInset: 0.2 * INCH, pinWidth: INCH / 2 } as const;
    expect(pinRange({ type: "random", samePins: false }, inch).low).toBeCloseTo(
      INCH / 8 + 0.4 * INCH,
      9,
    );
  });

  it("raises the default widest pin to the default narrowest on thin boards", () => {
    expect(pinRange({ type: "random", samePins: false }, { ...DEFAULTS, pinWidth: 2 })).toEqual({
      low: 5,
      high: 5,
    });
  });

  it("keeps a given end and the other default", () => {
    expect(pinRange({ type: "random", samePins: false, pinWidthMax: 6 }, DEFAULTS)).toEqual({
      low: 5,
      high: 6,
    });
    expect(pinRange({ type: "random", samePins: false, pinWidthMin: 10 }, DEFAULTS)).toEqual({
      low: 10,
      high: 12,
    });
  });

  it("moves a default end to stay on its side of a given one", () => {
    expect(pinRange({ type: "random", samePins: false, pinWidthMin: 20 }, DEFAULTS)).toEqual({
      low: 20,
      high: 20,
    });
    expect(pinRange({ type: "random", samePins: false, pinWidthMax: 3 }, DEFAULTS)).toEqual({
      low: 3,
      high: 3,
    });
  });

  it("keeps both ends when both are given", () => {
    const layout: RandomLayout = {
      type: "random",
      samePins: false,
      pinWidthMin: 5,
      pinWidthMax: 7,
    };
    expect(pinRange(layout, DEFAULTS)).toEqual({ low: 5, high: 7 });
  });

  it("raises an end narrower than the joint allows to the narrowest interior pin", () => {
    const least = GAP + 2;
    expect(
      pinRange({ type: "random", samePins: false, pinWidthMin: 1, pinWidthMax: 7 }, DEFAULTS),
    ).toEqual({
      low: least,
      high: 7,
    });
    expect(
      pinRange({ type: "random", samePins: false, pinWidthMin: 1, pinWidthMax: 2 }, DEFAULTS),
    ).toEqual({
      low: least,
      high: least,
    });
    expect(pinRange({ type: "random", samePins: false, pinWidthMax: 1 }, DEFAULTS)).toEqual({
      low: least,
      high: least,
    });
    const steep = { ...DEFAULTS, cutInset: 3 };
    expect(pinRange({ type: "random", samePins: false }, steep)).toEqual({ low: 9, high: 12 });
    expect(pinRange({ type: "random", samePins: false, pinWidthMin: 2 }, steep)).toEqual({
      low: GAP + 6,
      high: 12,
    });
  });
});

describe("pinRange with pins all the same width", () => {
  it("defaults to the default pin width, but keeping 1⁄8″ or 3 mm at the end", () => {
    expect(pinRange({ type: "random" }, DEFAULTS)).toEqual({ low: 8, high: 8 });
    expect(pinRange({ type: "random", samePins: true }, { ...DEFAULTS, pinWidth: 2 })).toEqual({
      low: 5,
      high: 5,
    });
  });

  it("takes the pin width given, down to the narrowest the joint allows", () => {
    expect(pinRange({ type: "random", pinWidth: 4 }, DEFAULTS)).toEqual({ low: 4, high: 4 });
    expect(pinRange({ type: "random", pinWidth: 1 }, DEFAULTS)).toEqual({
      low: GAP + 2,
      high: GAP + 2,
    });
  });
});

describe("narrowestPin", () => {
  it("leaves the smallest gap once each sloped side has moved in", () => {
    expect(narrowestPin(0, 3)).toBe(GAP);
    expect(narrowestPin(1, 3)).toBe(GAP + 3);
    expect(narrowestPin(2, 3)).toBe(GAP + 6);
  });

  it("leaves the gap asked for", () => {
    expect(narrowestPin(2, 3, 1)).toBe(7);
  });
});

describe("pinWidthOf", () => {
  it("defaults even and graduated pins to half the pin board", () => {
    expect(pinWidthOf({ type: "even" }, DEFAULTS)).toBe(8);
    expect(pinWidthOf({ type: "graduated", pinWidth: 6 }, DEFAULTS)).toBe(6);
  });

  it("takes the middle of a random range", () => {
    expect(pinWidthOf({ type: "random", samePins: false }, DEFAULTS)).toBe(8.5);
  });
});

describe("end pins", () => {
  it("are half pins unless the layout says, or full width, or as given", () => {
    expect(endPinWidthOf({ type: "even", pinWidth: 10 }, DEFAULTS)).toBe(5);
    expect(endPinWidthOf({ type: "even", pinWidth: 10, endPins: "full" }, DEFAULTS)).toBe(10);
    expect(endPinWidthOf({ type: "even", endPins: "custom", endPinWidth: 3 }, DEFAULTS)).toBe(3);
  });

  it("follow the joint's rule unless the layout says", () => {
    const full: LayoutDefaults = { ...DEFAULTS, endPins: "full" };
    expect(endPinWidthOf({ type: "even", pinWidth: 10 }, full)).toBe(10);
    expect(endPinWidthOf({ type: "graduated", pinWidth: 10 }, full)).toBe(10);
    expect(endPinWidthOf({ type: "even", pinWidth: 10, endPins: "half" }, full)).toBe(5);
    expect(endPinWidthOf({ type: "even", endPins: "custom", endPinWidth: 3 }, full)).toBe(3);
  });

  it("keep an even or graduated layout's end pins as asked, however narrow", () => {
    expect(endPinWidthOf({ type: "even", pinWidth: 1 }, DEFAULTS)).toBe(0.5);
    expect(endPinWidthOf({ type: "graduated", endPins: "custom", endPinWidth: 1 }, DEFAULTS)).toBe(
      1,
    );
  });

  it("keep 1⁄8″ or 3 mm at the end of the tail board on a random layout's end pins", () => {
    expect(
      endPinWidthOf({ type: "random", samePins: false, pinWidthMin: 6, pinWidthMax: 6 }, DEFAULTS),
    ).toBe(4);
    expect(
      endPinWidthOf({ type: "random", samePins: false, pinWidthMin: 9, pinWidthMax: 9 }, DEFAULTS),
    ).toBe(4.5);
    const inch = { ...DEFAULTS, units: "in", cutInset: 0.1 * INCH } as const;
    expect(endPinWidthOf({ type: "random", samePins: false }, inch)).toBeCloseTo(
      INCH / 8 + 0.1 * INCH,
      9,
    );
  });

  it("keep only as much as the narrowest pin set on a random layout keeps", () => {
    expect(
      endPinWidthOf(
        { type: "random", samePins: false, pinWidthMin: 4.5, pinWidthMax: 5 },
        DEFAULTS,
      ),
    ).toBe(3.5);
    expect(
      endPinWidthOf({ type: "random", samePins: false, pinWidthMin: 1, pinWidthMax: 2 }, DEFAULTS),
    ).toBe(GAP + 1);
    expect(
      endPinWidthOf({ type: "random", samePins: false, pinWidthMax: 1, endPins: "full" }, DEFAULTS),
    ).toBe(GAP + 2);
  });

  it("make a random layout's custom end pins no narrower than the joint allows", () => {
    expect(endPinWidthOf({ type: "random", endPins: "custom", endPinWidth: 0.5 }, DEFAULTS)).toBe(
      GAP + 1,
    );
    expect(endPinWidthOf({ type: "random", endPins: "custom", endPinWidth: 2 }, DEFAULTS)).toBe(2);
  });
});

describe("randomEndPins", () => {
  it("wants end pins that keep 1⁄8″ or 3 mm, and falls back on the rule's", () => {
    const layout: RandomLayout = {
      type: "random",
      samePins: false,
      pinWidthMin: 6,
      pinWidthMax: 6,
    };
    expect(randomEndPins(layout, DEFAULTS)).toEqual({ wanted: 4, least: 3 });
  });

  it("falls back on no narrower than the joint allows", () => {
    const layout: RandomLayout = {
      type: "random",
      samePins: false,
      pinWidthMin: 1,
      pinWidthMax: 1,
    };
    expect(randomEndPins(layout, DEFAULTS)).toEqual({ wanted: GAP + 1, least: GAP + 1 });
  });

  it("wants custom end pins as given, but no narrower than the joint allows", () => {
    const layout: RandomLayout = { type: "random", endPins: "custom", endPinWidth: 0.5 };
    expect(randomEndPins(layout, DEFAULTS)).toEqual({ wanted: GAP + 1, least: GAP + 1 });
  });
});
