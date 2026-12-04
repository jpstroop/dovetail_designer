import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { LayoutPlan } from "../../../src/core/layout/layoutPlan";
import { pinEdgesAt } from "../../../src/core/layout/pinLayout";
import { resolvePins } from "../../../src/core/layout/pinLayout";

function pin(low: number, high: number, straightLow = false, straightHigh = false) {
  return { low, high, straightLow, straightHigh };
}

describe("pinEdgesAt", () => {
  it("moves sloped sides inward", () => {
    expect(pinEdgesAt(pin(10, 20), 2)).toEqual([12, 18]);
  });

  it("keeps straight sides in place", () => {
    expect(pinEdgesAt(pin(0, 10, true), 2)).toEqual([0, 8]);
    expect(pinEdgesAt(pin(0, 10, false, true), 2)).toEqual([2, 10]);
  });
});

describe("resolvePins", () => {
  it("shares the remaining width among the tails by weight", () => {
    const plan: LayoutPlan = { pinWidths: [5, 10, 5], tailWeights: [1, 3] };
    const layout = resolvePins(plan, 10, 110, 2, 2, "mm");
    expect(layout.pins).toEqual([pin(10, 15, true), pin(35, 45), pin(105, 110, false, true)]);
    expect(layout.tails).toEqual([
      [15, 35],
      [45, 105],
    ]);
    expect(layout.inset).toBe(2);
  });

  it("rejects pins that fill the span", () => {
    const plan: LayoutPlan = { pinWidths: [60, 40], tailWeights: [1] };
    expect(() => resolvePins(plan, 0, 100, 1, 1, "in")).toThrow(
      /^pins add up to ~3 15⁄16″ at the baseline, leaving no room for tails in ~3 15⁄16″$/,
    );
  });

  it("rejects pins that leave less than a sixteenth between tails", () => {
    const plan: LayoutPlan = { pinWidths: [5, 7, 5], tailWeights: [1, 1] };
    expect(() => resolvePins(plan, 0, 100, 3, 3, "mm")).toThrow(
      /^pin 2 is 7 mm at the baseline, which leaves 1 mm between the tails at the end of the tail board; make it at least 7.6 mm at the baseline to leave 1.6 mm to saw and chop$/,
    );
  });

  it("measures the gap at the end of proud tails", () => {
    const plan: LayoutPlan = { pinWidths: [8, 8, 8], tailWeights: [1, 1] };
    expect(resolvePins(plan, 0, 100, 3, 3, "mm").inset).toBe(3);
    expect(() => resolvePins(plan, 0, 100, 3, 4.5, "mm")).toThrow(
      /pin 2 is 8 mm .* leaves 0 mm between the tails/,
    );
  });

  it("accepts exactly a sixteenth", () => {
    const plan: LayoutPlan = { pinWidths: [5, CONFIG.minGap + 6, 5], tailWeights: [1, 1] };
    expect(resolvePins(plan, 0, 100, 3, 3, "mm").pins).toHaveLength(3);
  });

  it("gives end pins one sloped side", () => {
    const plan: LayoutPlan = { pinWidths: [4, 10], tailWeights: [1] };
    expect(() => resolvePins(plan, 0, 100, 3, 3, "in")).toThrow(
      /pin 1 is ~5⁄32″ .* leaves ~3⁄64″ .* at least 3⁄16″ at/,
    );
  });
});
