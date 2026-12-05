import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { MiterEdges } from "../../../src/core/joint/halfTails";
import type { LayoutPlan } from "../../../src/core/layout/layoutPlan";
import { edgesAt } from "../../../src/core/layout/pinLayout";
import { resolvePins } from "../../../src/core/layout/pinLayout";

function pin(low: number, high: number, straightLow = false, straightHigh = false) {
  return { low, high, straightLow, straightHigh };
}

const NONE: HalfTails = { bottom: false, top: false };
const BOTH: HalfTails = { bottom: true, top: true };

function plan(
  pinWidths: ReadonlyArray<number>,
  tailWeights: ReadonlyArray<number>,
  halfTails: HalfTails = NONE,
  minGap: number = CONFIG.minGap,
  miterEdges?: MiterEdges,
): LayoutPlan {
  return { pinWidths, tailWeights, halfTails, miterEdges, minGap };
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
    const layout = resolvePins(given, 10, 110, 2, 2, "mm");
    expect(layout.pins).toEqual([pin(10, 15, true), pin(35, 45), pin(105, 110, false, true)]);
    expect(layout.tails).toEqual([pin(15, 35), pin(45, 105)]);
    expect(layout.inset).toBe(2);
  });

  it("rejects pins that fill the span", () => {
    const given = plan([60, 40], [1]);
    expect(() => resolvePins(given, 0, 100, 1, 1, "in")).toThrow(
      /^pins add up to ~3 15⁄16″ at the baseline, leaving no room for tails in ~3 15⁄16″$/,
    );
  });

  it("rejects pins that leave less than a sixteenth between tails", () => {
    const given = plan([5, 7, 5], [1, 1]);
    expect(() => resolvePins(given, 0, 100, 3, 3, "mm")).toThrow(
      /^pin 2 is 7 mm at the baseline, which leaves 1 mm between the tails at the end of the tail board; make it at least 7.6 mm at the baseline to leave 1.6 mm to saw and chop$/,
    );
  });

  it("states the plan's own smallest gap", () => {
    const given = plan([5, 6, 5], [1, 1], NONE, CONFIG.londonMinGap);
    expect(() => resolvePins(given, 0, 100, 3, 3, "in")).toThrow(
      /^pin 2 is ~15⁄64″ at the baseline, which leaves 0″ between the tails at the end of the tail board; make it at least 9⁄32″ at the baseline to leave 1⁄32″ to saw and chop$/,
    );
    expect(() => resolvePins(given, 0, 100, 3, 3, "mm")).toThrow(/at least 6.8 mm .* 0.8 mm to/);
  });

  it("accepts exactly the plan's own smallest gap, at end pins too", () => {
    const gap = CONFIG.londonMinGap;
    const given = plan([gap + 3, gap + 6, gap + 3], [1, 1], NONE, gap);
    expect(resolvePins(given, 0, 100, 3, 3, "mm").pins).toHaveLength(3);
    const end = plan([gap + 2.9, gap + 6, gap + 3], [1, 1], NONE, gap);
    expect(() => resolvePins(end, 0, 100, 3, 3, "mm")).toThrow(/^pin 1 .* 0.8 mm to saw/);
  });

  it("lets a pin come to a point, but not cross, when the plan leaves no gap", () => {
    const point = plan([6, 6], [1, 1, 1], BOTH, 0);
    const layout = resolvePins(point, 0, 100, 3, 3, "mm");
    const [low, high] = edgesAt(layout.pins[0] ?? pin(0, 0), 3);
    expect(high - low).toBe(0);
    const crossing = plan([6, 5.9], [1, 1, 1], BOTH, 0);
    expect(() => resolvePins(crossing, 0, 100, 3, 3, "in")).toThrow(
      /^pin 2 is ~15⁄64″ at the baseline, which closes up before the end of the tail board; make it at least 1⁄4″ at the baseline so it comes to a point no sooner than the outer corner$/,
    );
  });

  it("keeps a half tail at a sixteenth when the plan's gap is smaller", () => {
    const given = plan([10, 10], [0.01, 1, 1], BOTH, CONFIG.londonMinGap);
    expect(() => resolvePins(given, 0, 100, 2, 2, "in")).toThrow(/at least 1⁄16″ to leave room/);
  });

  it("measures the gap at the end of proud tails", () => {
    const given = plan([8, 8, 8], [1, 1]);
    expect(resolvePins(given, 0, 100, 3, 3, "mm").inset).toBe(3);
    expect(() => resolvePins(given, 0, 100, 3, 4.5, "mm")).toThrow(
      /pin 2 is 8 mm .* leaves 0 mm between the tails/,
    );
  });

  it("accepts exactly a sixteenth", () => {
    const given = plan([5, CONFIG.minGap + 6, 5], [1, 1]);
    expect(resolvePins(given, 0, 100, 3, 3, "mm").pins).toHaveLength(3);
  });

  it("gives end pins one sloped side", () => {
    const given = plan([4, 10], [1]);
    expect(() => resolvePins(given, 0, 100, 3, 3, "in")).toThrow(
      /pin 1 is ~5⁄32″ .* leaves ~3⁄64″ .* at least 3⁄16″ at/,
    );
  });

  it("puts half tails square to both ends, between pins sloped on both sides", () => {
    const layout = resolvePins(plan([10, 10], [1, 2, 1], BOTH), 10, 110, 2, 2, "mm");
    expect(layout.tails).toEqual([pin(10, 30, true), pin(40, 80), pin(90, 110, false, true)]);
    expect(layout.pins).toEqual([pin(30, 40), pin(80, 90)]);
  });

  it("puts a half tail at the bottom only", () => {
    const layout = resolvePins(
      plan([10, 5], [1, 2], { bottom: true, top: false }),
      0,
      100,
      2,
      2,
      "mm",
    );
    expect(layout.tails[0]).toEqual(pin(0, 85 / 3, true));
    expect(layout.pins.at(-1)).toEqual(pin(95, 100, false, true));
    expect(layout.pins[0]?.straightLow).toBe(false);
  });

  it("puts a half tail at the top only", () => {
    const layout = resolvePins(
      plan([5, 10], [2, 1], { bottom: false, top: true }),
      0,
      100,
      2,
      2,
      "mm",
    );
    expect(layout.pins[0]).toEqual(pin(0, 5, true));
    expect(layout.tails).toEqual([pin(5, 5 + 170 / 3), pin(5 + 170 / 3 + 10, 100, false, true)]);
  });

  it("spaces plain miters like half tails, apart from the tails", () => {
    const miters = { width: undefined };
    const layout = resolvePins(
      plan([10, 10], [1, 2, 1], BOTH, CONFIG.minGap, miters),
      0,
      100,
      2,
      2,
      "mm",
    );
    expect(layout.bands).toEqual([pin(0, 20, true), pin(80, 100, false, true)]);
    expect(layout.tails).toEqual([pin(30, 70)]);
    expect(layout.pins).toEqual([pin(20, 30), pin(70, 80)]);
  });

  it("keeps plain miters of a set width, however narrow, the tails sharing what's left", () => {
    const miters = { width: 1 };
    const layout = resolvePins(
      plan([10, 10], [1, 2, 1], BOTH, CONFIG.minGap, miters),
      0,
      100,
      2,
      2,
      "mm",
    );
    expect(layout.bands).toEqual([pin(0, 1, true), pin(99, 100, false, true)]);
    expect(layout.tails).toEqual([pin(11, 89)]);
    expect(() =>
      resolvePins(
        plan([10, 10], [1, 2, 1], BOTH, CONFIG.minGap, { width: 40 }),
        0,
        100,
        2,
        2,
        "mm",
      ),
    ).toThrow(/^pins add up to 20 mm at the baseline, leaving no room for tails in 20 mm$/);
  });

  it("rejects a half tail too narrow to saw and chop", () => {
    expect(() => resolvePins(plan([10, 10], [0.01, 1, 1], BOTH), 0, 100, 2, 2, "in")).toThrow(
      /^tail 1, a half tail, is ~1⁄64″ at the baseline; make it at least 1⁄16″ to leave room to saw and chop its socket$/,
    );
    expect(() => resolvePins(plan([10, 10], [1, 1, 0.01], BOTH), 0, 100, 2, 2, "in")).toThrow(
      /^tail 3, a half tail, is/,
    );
  });

  it("accepts a half tail of exactly a sixteenth", () => {
    const share = (2 * CONFIG.minGap) / (80 - CONFIG.minGap);
    const layout = resolvePins(plan([10, 10], [share, 1, 1], BOTH), 0, 100, 2, 2, "mm");
    expect(layout.tails[0]?.high).toBeCloseTo(CONFIG.minGap, 9);
  });
});
