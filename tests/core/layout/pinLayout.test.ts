import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { RulerSpan } from "../../../src/core/drawing/rulerReadings";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { MiterEdges } from "../../../src/core/joint/miterEdges";
import type { LayoutPlan } from "../../../src/core/layout/layoutPlan";
import type { Part } from "../../../src/core/layout/pinLayout";
import { edgesAt } from "../../../src/core/layout/pinLayout";
import { resolvePins } from "../../../src/core/layout/pinLayout";

function pin(low: number, high: number, straightLow = false, straightHigh = false): Part {
  return { low, high, straightLow, straightHigh };
}

const NONE: HalfTails = { bottom: false, top: false };
const BOTH: HalfTails = { bottom: true, top: true };

function plan(
  pinWidths: ReadonlyArray<number>,
  tailWeights: ReadonlyArray<number>,
  halfTails: HalfTails = NONE,
  miterEdges?: MiterEdges,
  ruler?: RulerSpan,
): LayoutPlan {
  return { pinWidths, tailWeights, halfTails, miterEdges, ruler };
}

describe("edgesAt", () => {
  it("moves sloped sides inward", () => {
    expect(edgesAt(pin(10, 20), 2)).toEqual([12, 18]);
  });

  it("keeps straight sides in place", () => {
    expect(edgesAt(pin(0, 10, true), 2)).toEqual([0, 8]);
    expect(edgesAt(pin(0, 10, false, true), 2)).toEqual([2, 10]);
  });

  it("moves a tail's sloped sides outward with a negative inset", () => {
    expect(edgesAt(pin(10, 20), -2)).toEqual([8, 22]);
    expect(edgesAt(pin(0, 10, true), -2)).toEqual([0, 12]);
  });
});

describe("resolvePins", () => {
  it("shares the remaining width among the tails by weight", () => {
    const given = plan([5, 10, 5], [1, 3]);
    const layout = resolvePins(given, { start: 10, end: 110, inset: 2, cutInset: 2 }, "mm");
    expect(layout.pins).toEqual([pin(10, 15, true), pin(35, 45), pin(105, 110, false, true)]);
    expect(layout.tails).toEqual([pin(15, 35), pin(45, 105)]);
    expect(layout.inset).toBe(2);
    expect(layout.ruler).toBeUndefined();
  });

  it("carries the ruler the plan's tails were fitted to", () => {
    const ruler: RulerSpan = { span: 150, step: 5 };
    const given = plan([5, 10, 5], [1, 3], NONE, undefined, ruler);
    const span = { start: 10, end: 110, inset: 2, cutInset: 2 };
    expect(resolvePins(given, span, "mm").ruler).toBe(ruler);
    const mitered = plan([10, 10], [1, 1, 1], BOTH, { width: 5 }, ruler);
    expect(resolvePins(mitered, span, "mm").ruler).toBe(ruler);
  });

  it("shares the width by weight however large the weights", () => {
    const given = plan([5, 10, 5], [Number.MAX_VALUE, Number.MAX_VALUE]);
    const layout = resolvePins(given, { start: 10, end: 110, inset: 2, cutInset: 2 }, "mm");
    expect(layout.tails).toEqual([pin(15, 55), pin(65, 105)]);
  });

  it("rejects pins that fill the span", () => {
    const given = plan([60, 40], [1]);
    expect(() => resolvePins(given, { start: 0, end: 100, inset: 1, cutInset: 1 }, "in")).toThrow(
      /^pins add up to ~3 15⁄16″ at the baseline, leaving no room for tails in ~3 15⁄16″$/,
    );
  });

  it("rejects pins that leave less than 1⁄64″ between tails", () => {
    const given = plan([5, 6.3, 5], [1, 1]);
    expect(() => resolvePins(given, { start: 0, end: 100, inset: 3, cutInset: 3 }, "mm")).toThrow(
      /^pin 2 is 6.3 mm at the baseline, which leaves 0.3 mm between the tails at the end of the tail board; make it at least 6.4 mm at the baseline to leave 0.4 mm to saw and chop$/,
    );
  });

  it("accepts exactly the smallest gap, at end pins too", () => {
    const gap = CONFIG.minGap;
    const given = plan([gap + 3, gap + 6, gap + 3], [1, 1], NONE);
    expect(
      resolvePins(given, { start: 0, end: 100, inset: 3, cutInset: 3 }, "mm").pins,
    ).toHaveLength(3);
    const end = plan([gap + 2.9, gap + 6, gap + 3], [1, 1], NONE);
    expect(() => resolvePins(end, { start: 0, end: 100, inset: 3, cutInset: 3 }, "mm")).toThrow(
      /^pin 1 .* 0.4 mm to saw/,
    );
  });

  it("keeps a half tail at 1⁄16″, wider than the gap between tails", () => {
    const given = plan([10, 10], [0.01, 1, 1], BOTH);
    expect(() => resolvePins(given, { start: 0, end: 100, inset: 2, cutInset: 2 }, "in")).toThrow(
      /at least 1⁄16″ to leave room/,
    );
  });

  it("measures the gap at the end of proud tails", () => {
    const given = plan([8, 8, 8], [1, 1]);
    expect(resolvePins(given, { start: 0, end: 100, inset: 3, cutInset: 3 }, "mm").inset).toBe(3);
    expect(() => resolvePins(given, { start: 0, end: 100, inset: 3, cutInset: 4.5 }, "mm")).toThrow(
      /pin 2 is 8 mm .* leaves 0 mm between the tails/,
    );
  });

  it("accepts exactly 1⁄64″", () => {
    const given = plan([5, CONFIG.minGap + 6, 5], [1, 1]);
    expect(
      resolvePins(given, { start: 0, end: 100, inset: 3, cutInset: 3 }, "mm").pins,
    ).toHaveLength(3);
  });

  it("gives end pins one sloped side", () => {
    const given = plan([3.25, 10], [1]);
    expect(() => resolvePins(given, { start: 0, end: 100, inset: 3, cutInset: 3 }, "in")).toThrow(
      /pin 1 is ~1⁄8″ .* leaves ~1⁄64″ .* at least 9⁄64″ at/,
    );
  });

  it("puts half tails square to both ends, between pins sloped on both sides", () => {
    const layout = resolvePins(
      plan([10, 10], [1, 2, 1], BOTH),
      { start: 10, end: 110, inset: 2, cutInset: 2 },
      "mm",
    );
    expect(layout.tails).toEqual([pin(10, 30, true), pin(40, 80), pin(90, 110, false, true)]);
    expect(layout.pins).toEqual([pin(30, 40), pin(80, 90)]);
  });

  it("puts a half tail at the bottom only", () => {
    const layout = resolvePins(
      plan([10, 5], [1, 2], { bottom: true, top: false }),
      { start: 0, end: 100, inset: 2, cutInset: 2 },
      "mm",
    );
    expect(layout.tails[0]).toEqual(pin(0, 85 / 3, true));
    expect(layout.pins.at(-1)).toEqual(pin(95, 100, false, true));
    expect(layout.pins[0]?.straightLow).toBe(false);
  });

  it("puts a half tail at the top only", () => {
    const layout = resolvePins(
      plan([5, 10], [2, 1], { bottom: false, top: true }),
      { start: 0, end: 100, inset: 2, cutInset: 2 },
      "mm",
    );
    expect(layout.pins[0]).toEqual(pin(0, 5, true));
    expect(layout.tails).toEqual([pin(5, 5 + 170 / 3), pin(5 + 170 / 3 + 10, 100, false, true)]);
  });

  it("spaces plain miters like half tails, apart from the tails", () => {
    const miters = { width: undefined };
    const layout = resolvePins(
      plan([10, 10], [1, 2, 1], BOTH, miters),
      { start: 0, end: 100, inset: 2, cutInset: 2 },
      "mm",
    );
    expect(layout.plainMiters).toEqual([pin(0, 20, true), pin(80, 100, false, true)]);
    expect(layout.tails).toEqual([pin(30, 70)]);
    expect(layout.pins).toEqual([pin(20, 30), pin(70, 80)]);
  });

  it("keeps plain miters of a set width, however narrow, the tails sharing what's left", () => {
    const miters = { width: 1 };
    const layout = resolvePins(
      plan([10, 10], [1, 2, 1], BOTH, miters),
      { start: 0, end: 100, inset: 2, cutInset: 2 },
      "mm",
    );
    expect(layout.plainMiters).toEqual([pin(0, 1, true), pin(99, 100, false, true)]);
    expect(layout.tails).toEqual([pin(11, 89)]);
    expect(() =>
      resolvePins(
        plan([10, 10], [1, 2, 1], BOTH, { width: 40 }),
        { start: 0, end: 100, inset: 2, cutInset: 2 },
        "mm",
      ),
    ).toThrow(/^pins add up to 20 mm at the baseline, leaving no room for tails in 20 mm$/);
  });

  it("rejects a half tail too narrow to saw and chop", () => {
    expect(() =>
      resolvePins(
        plan([10, 10], [0.01, 1, 1], BOTH),
        { start: 0, end: 100, inset: 2, cutInset: 2 },
        "in",
      ),
    ).toThrow(
      /^tail 1, a half tail, is ~1⁄64″ at the baseline; make it at least 1⁄16″ to leave room to saw and chop its socket$/,
    );
    expect(() =>
      resolvePins(
        plan([10, 10], [1, 1, 0.01], BOTH),
        { start: 0, end: 100, inset: 2, cutInset: 2 },
        "in",
      ),
    ).toThrow(/^tail 3, a half tail, is/);
  });

  it("checks the bottom half tail, then the pins, then the top half tail", () => {
    const span = { start: 0, end: 100, inset: 6, cutInset: 6 };
    expect(() => resolvePins(plan([10, 10], [0.01, 1, 0.01], BOTH), span, "mm")).toThrow(
      /^tail 1, a half tail, is/,
    );
    expect(() => resolvePins(plan([10, 10], [1, 1, 0.01], BOTH), span, "mm")).toThrow(/^pin 1 is/);
  });

  it("accepts a half tail of exactly 1⁄16″", () => {
    const share = (2 * CONFIG.halfTailMinWidth) / (80 - CONFIG.halfTailMinWidth);
    const layout = resolvePins(
      plan([10, 10], [share, 1, 1], BOTH),
      { start: 0, end: 100, inset: 2, cutInset: 2 },
      "mm",
    );
    expect(layout.tails[0]?.high).toBeCloseTo(CONFIG.halfTailMinWidth, 9);
  });
});
