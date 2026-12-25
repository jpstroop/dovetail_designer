import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { RandomLayout } from "../../../src/core/layout/layout";
import type { LayoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { endPinWidthOf } from "../../../src/core/layout/layoutDefaults";
import type { RandomTails } from "../../../src/core/layout/randomTails";
import { randomTails } from "../../../src/core/layout/randomTails";
import type { TailPlacement } from "../../../src/core/layout/randomTails";
import { inches } from "../../support/makeDesign";
import { TOLERANCE } from "../../support/onStep";
import { onStep } from "../../support/onStep";

const NONE: HalfTails = { bottom: false, top: false };

const BOTH: HalfTails = { bottom: true, top: true };

const DEFAULTS: LayoutDefaults = {
  span: 150,
  width: 150,
  spanStart: 0,
  inset: 2,
  cutInset: 2,
  units: "mm",
  tails: 4,
  pinWidth: 10,
  halfTails: NONE,
  miterEdges: undefined,
  endPins: "half",
};

const LAYOUT: RandomLayout = {
  type: "random",
  samePins: false,
  seed: 4,
  pinWidthMin: 6,
  pinWidthMax: 14,
};

function fitted(
  layout: RandomLayout,
  defaults: LayoutDefaults = DEFAULTS,
  placement: TailPlacement = "ruler",
): RandomTails {
  const tails = randomTails(layout, defaults, endPinWidthOf(layout, defaults), placement);
  if (tails === undefined) {
    throw new Error("the random tails don't fit");
  }
  return tails;
}

function centers(
  tails: RandomTails,
  layout: RandomLayout,
  defaults: LayoutDefaults,
): ReadonlyArray<number> {
  const { halfTails: ends, inset, spanStart } = defaults;
  const end = ends.bottom ? 0 : endPinWidthOf(layout, defaults);
  let low = spanStart + end;
  return tails.tails.map((width, index) => {
    const middle = low + width / 2;
    low += width + (tails.pins[index] ?? 0);
    const half = (index === 0 && ends.bottom) || (index === tails.tails.length - 1 && ends.top);
    return half ? middle + (index === 0 ? inset : -inset) / 2 : middle;
  });
}

describe("randomTails", () => {
  it("fills the span with pins in their range and tails within the variation of one width", () => {
    for (const variation of [0, 0.3, 0.9]) {
      for (const seed of [0, 1, 2, 3]) {
        const tails = fitted({ ...LAYOUT, seed, variation }, DEFAULTS);
        const end = endPinWidthOf(LAYOUT, DEFAULTS);
        const total = [...tails.pins, ...tails.tails].reduce((sum, width) => sum + width, 0);
        expect(total + 2 * end).toBeCloseTo(DEFAULTS.span, 9);
        expect(tails.pins).toHaveLength(3);
        for (const pin of tails.pins) {
          expect(pin).toBeGreaterThanOrEqual(6 - TOLERANCE);
          expect(pin).toBeLessThanOrEqual(14 + TOLERANCE);
        }
        const most = Math.max(...tails.tails);
        const least = Math.min(...tails.tails);
        expect(most).toBeLessThanOrEqual((least * (1 + variation)) / (1 - variation) + TOLERANCE);
      }
    }
  });

  it("puts every tail's center on a mark of the ruler it was fitted to", () => {
    for (const seed of [0, 1, 2, 3, 4, 5]) {
      const tails = fitted({ ...LAYOUT, seed });
      const ruler = tails.ruler;
      expect(ruler?.step).toBe(CONFIG.ruler.randomMarks.mm);
      for (const at of centers(tails, LAYOUT, DEFAULTS)) {
        expect(onStep((at * (ruler?.span ?? 0)) / DEFAULTS.width, ruler?.step ?? 1)).toBe(true);
      }
    }
  });

  it("lays the ruler across the whole width, from the bottom edge past any miter", () => {
    const mitered: LayoutDefaults = { ...DEFAULTS, span: 130, width: 150, spanStart: 12 };
    const tails = fitted(LAYOUT, mitered);
    const ruler = tails.ruler;
    expect(ruler).toBeDefined();
    for (const at of centers(tails, LAYOUT, mitered)) {
      expect(onStep((at * (ruler?.span ?? 0)) / mitered.width, ruler?.step ?? 1)).toBe(true);
    }
  });

  it("reads half tails' centers at the end of the tail board, and keeps them wide enough", () => {
    const halved: LayoutDefaults = { ...DEFAULTS, halfTails: BOTH, inset: 3 };
    for (const seed of [0, 1, 2, 3]) {
      const tails = fitted({ ...LAYOUT, seed, variation: 0.95 }, halved);
      expect(tails.tails).toHaveLength(6);
      expect(tails.pins).toHaveLength(5);
      const ruler = tails.ruler;
      for (const at of centers(tails, LAYOUT, halved)) {
        expect(onStep((at * (ruler?.span ?? 0)) / halved.width, ruler?.step ?? 1)).toBe(true);
      }
      for (const half of [tails.tails[0] ?? 0, tails.tails.at(-1) ?? 0]) {
        expect(half).toBeGreaterThanOrEqual(CONFIG.halfTailMinWidth - TOLERANCE);
      }
    }
  });

  it("gives the same tails for the same seed, and other tails for others", () => {
    expect(fitted(LAYOUT)).toEqual(fitted(LAYOUT));
    const seen = new Set(
      [0, 1, 2, 3, 4, 5, 6, 7].map((seed) => JSON.stringify(fitted({ ...LAYOUT, seed }))),
    );
    expect(seen.size).toBeGreaterThan(4);
  });

  it("keeps every pin one width by default, varying only the tails, the same for the same seed", () => {
    const same: RandomLayout = { type: "random", seed: 4, pinWidth: 9 };
    const tails = fitted(same, DEFAULTS, "free");
    expect(tails.pins).toHaveLength(3);
    for (const pin of tails.pins) {
      expect(pin).toBeCloseTo(9, 9);
    }
    expect(new Set(tails.tails.map((width) => width.toFixed(6))).size).toBeGreaterThan(1);
    expect(fitted(same, DEFAULTS, "free")).toEqual(tails);
    const seen = new Set(
      [0, 1, 2, 3, 4, 5, 6, 7].map((seed) =>
        JSON.stringify(fitted({ ...same, seed }, DEFAULTS, "free")),
      ),
    );
    expect(seen.size).toBeGreaterThan(4);
  });

  it("fits the tails anywhere when placed freely, and not at all where no ruler's marks will do", () => {
    const single: RandomLayout = { type: "random", tails: 1, variation: 0 };
    const off: LayoutDefaults = { ...DEFAULTS, span: 130, width: 149, spanStart: 7 };
    expect(randomTails(single, off, endPinWidthOf(single, off), "ruler")).toBeUndefined();
    const tails = fitted(single, off, "free");
    expect(tails.ruler).toBeUndefined();
    expect(tails.pins).toEqual([]);
    expect(tails.tails[0]).toBeCloseTo(130 - 2 * endPinWidthOf(single, off), 9);
  });

  it("shares the width as narrowest pins would when pins the middle of the range don't fit", () => {
    const tails = fitted({
      type: "random",
      samePins: false,
      tails: 7,
      pinWidthMin: 6,
      pinWidthMax: 30,
    });
    expect(Math.min(...tails.pins)).toBeGreaterThanOrEqual(6 - TOLERANCE);
    expect(Math.max(...tails.tails)).toBeGreaterThan(0);
  });

  it("widens half tails to the narrowest that can be cut, where the span has room", () => {
    const narrow: LayoutDefaults = { ...DEFAULTS, span: 20, width: 20, halfTails: BOTH, inset: 1 };
    const layout: RandomLayout = {
      type: "random",
      samePins: false,
      tails: 2,
      pinWidthMin: 3,
      pinWidthMax: 3,
    };
    const tails = fitted(layout, narrow, "free");
    for (const half of [tails.tails[0] ?? 0, tails.tails.at(-1) ?? 0]) {
      expect(half).toBeGreaterThanOrEqual(CONFIG.halfTailMinWidth - TOLERANCE);
    }
  });

  it("gives nothing when the tails can't fit, or for a joint with plain miters", () => {
    expect(
      randomTails({ ...LAYOUT, tails: 30 }, DEFAULTS, endPinWidthOf(LAYOUT, DEFAULTS), "free"),
    ).toBeUndefined();
    const mitered: LayoutDefaults = { ...DEFAULTS, halfTails: BOTH, miterEdges: { width: 5 } };
    expect(randomTails(LAYOUT, mitered, endPinWidthOf(LAYOUT, mitered), "free")).toBeUndefined();
  });

  it("fits inches to quarter-inch marks", () => {
    const board: LayoutDefaults = { ...DEFAULTS, span: inches(6), width: inches(6), units: "in" };
    const tails = fitted(
      { type: "random", samePins: false, pinWidthMin: inches(0.2), pinWidthMax: inches(0.5) },
      board,
    );
    expect(tails.ruler?.step).toBe(CONFIG.inch / 4);
    expect(tails.ruler?.span).toBeCloseTo(inches(7.5), 9);
  });
});
