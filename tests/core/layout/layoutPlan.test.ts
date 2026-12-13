import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { settle } from "../../../src/core/design/design";
import type { Design } from "../../../src/core/design/design";
import { evaluate } from "../../../src/core/evaluate";
import { jointLayoutDefaults } from "../../../src/core/joint/fitJoint";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { Joint } from "../../../src/core/joint/joint";
import { nothingProud } from "../../../src/core/joint/joint";
import type { CustomLayout } from "../../../src/core/layout/layout";
import type { RandomLayout } from "../../../src/core/layout/layout";
import type { EndPinFields } from "../../../src/core/layout/layout";
import type { LayoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { endPinWidthOf } from "../../../src/core/layout/layoutDefaults";
import { pinRange } from "../../../src/core/layout/layoutDefaults";
import { customTailWeights } from "../../../src/core/layout/layoutPlan";
import { planLayout } from "../../../src/core/layout/layoutPlan";
import { withHalfTailWeights } from "../../../src/core/layout/layoutPlan";
import type { LayoutPlan } from "../../../src/core/layout/layoutPlan";
import type { Part } from "../../../src/core/layout/pinLayout";
import { resolvePins } from "../../../src/core/layout/pinLayout";
import { inches } from "../../support/makeDesign";

const NONE: HalfTails = { bottom: false, top: false };
const BOTH: HalfTails = { bottom: true, top: true };
const BOTTOM: HalfTails = { bottom: true, top: false };
const TOP: HalfTails = { bottom: false, top: true };
const DEFAULTS: LayoutDefaults = {
  span: 100,
  tails: 5,
  pinWidth: 8,
  cutInset: 1,
  halfTails: NONE,
  miterEdges: undefined,
};

function halved(halfTails: HalfTails): LayoutDefaults {
  return { ...DEFAULTS, halfTails };
}

function halfTailWidths(plan: LayoutPlan, span: number): ReadonlyArray<number> {
  const { tails } = resolvePins(plan, { start: 0, end: span, inset: 1, cutInset: 1 }, "mm");
  const ends: ReadonlyArray<Part | undefined> = [tails[0], tails.at(-1)];
  return ends.map((tail) => (tail === undefined ? 0 : tail.high - tail.low));
}

describe("planLayout", () => {
  it("gives an even layout equal pins and tails", () => {
    expect(planLayout({ type: "even", tails: 3, pinWidth: 10 }, DEFAULTS)).toEqual({
      pinWidths: [5, 10, 10, 5],
      tailWeights: [1, 1, 1],
      halfTails: NONE,
      miterEdges: undefined,
    });
  });

  it("gives a single tail only end pins", () => {
    const plan = planLayout({ type: "even", tails: 1, pinWidth: 10 }, DEFAULTS);
    expect(plan.pinWidths).toEqual([5, 5]);
  });

  it("fills an even layout's tails and pins from the defaults", () => {
    expect(planLayout({ type: "even" }, DEFAULTS)).toEqual({
      pinWidths: [4, 8, 8, 8, 8, 4],
      tailWeights: [1, 1, 1, 1, 1],
      halfTails: NONE,
      miterEdges: undefined,
    });
  });

  it("grows graduated tails toward the bottom", () => {
    const plan = planLayout({ type: "graduated", tails: 3, pinWidth: 10, ratio: 2 }, DEFAULTS);
    expect(plan.tailWeights).toEqual([1, 0.5, 0.25]);
    expect(plan.pinWidths).toEqual([5, 10, 10, 5]);
  });

  it("grows graduated tails toward the top for a ratio under 1", () => {
    const plan = planLayout({ type: "graduated", tails: 3, ratio: 0.5 }, DEFAULTS);
    expect(plan.tailWeights).toEqual([0.25, 0.5, 1]);
  });

  it("keeps graduated weights finite for any ratio", () => {
    const steep = planLayout({ type: "graduated", tails: 3, ratio: Number.MAX_VALUE }, DEFAULTS);
    expect(steep.tailWeights[0]).toBe(1);
    expect(steep.tailWeights.every(Number.isFinite)).toBe(true);
    const shallow = planLayout({ type: "graduated", tails: 3, ratio: Number.MIN_VALUE }, DEFAULTS);
    expect(shallow.tailWeights).toEqual([0, Number.MIN_VALUE, 1]);
  });

  it("grades by 1.25 by default", () => {
    expect(planLayout({ type: "graduated", tails: 2, pinWidth: 10 }, DEFAULTS).tailWeights).toEqual(
      [1, 0.8],
    );
    const weights = planLayout({ type: "graduated" }, DEFAULTS).tailWeights;
    [0, 1, 2, 3, 4].forEach((power, index) => {
      expect(weights[index]).toBeCloseTo(0.8 ** power, 12);
    });
  });

  const random = (seed: number, variation = 0.5): RandomLayout => ({
    type: "random",
    tails: 4,
    seed,
    pinWidthMin: 6,
    pinWidthMax: 12,
    variation,
  });

  it("gives the same random plan for the same seed", () => {
    expect(planLayout(random(7), DEFAULTS)).toEqual(planLayout(random(7), DEFAULTS));
    expect(planLayout(random(7), DEFAULTS)).not.toEqual(planLayout(random(8), DEFAULTS));
  });

  it("keeps random sizes in range", () => {
    const plan = planLayout(random(3, 0.25), DEFAULTS);
    expect(plan.pinWidths[0]).toBe(4.5);
    expect(plan.pinWidths.at(-1)).toBe(4.5);
    for (const width of plan.pinWidths.slice(1, -1)) {
      expect(width).toBeGreaterThanOrEqual(6);
      expect(width).toBeLessThanOrEqual(12);
    }
    expect(plan.tailWeights).toHaveLength(4);
    for (const weight of plan.tailWeights) {
      expect(weight).toBeGreaterThanOrEqual(0.75);
      expect(weight).toBeLessThanOrEqual(1.25);
    }
  });

  it("fills a random layout from the defaults, seed 1", () => {
    const plan = planLayout({ type: "random" }, DEFAULTS);
    expect(plan).toEqual(planLayout({ type: "random", seed: 1 }, DEFAULTS));
    expect(plan.tailWeights).toHaveLength(5);
    expect(plan.pinWidths[0]).toBe(4);
    for (const width of plan.pinWidths.slice(1, -1)) {
      expect(width).toBeGreaterThanOrEqual(4);
      expect(width).toBeLessThanOrEqual(12);
    }
  });

  it("keeps random pins no narrower than the joint allows", () => {
    const plan = planLayout({ type: "random", pinWidthMin: 1, pinWidthMax: 2 }, DEFAULTS);
    const least = CONFIG.minGap + 2;
    expect(plan.pinWidths).toEqual([
      CONFIG.minGap + 1,
      least,
      least,
      least,
      least,
      CONFIG.minGap + 1,
    ]);
  });

  it("makes custom tails equal by default", () => {
    expect(planLayout({ type: "custom", pinWidths: [4, 8, 4] }, DEFAULTS)).toEqual({
      pinWidths: [4, 8, 4],
      tailWeights: [1, 1],
      halfTails: NONE,
      miterEdges: undefined,
    });
  });

  it("keeps custom weights", () => {
    const layout: CustomLayout = { type: "custom", pinWidths: [4, 8, 4], tailWeights: [2, 1] };
    expect(planLayout(layout, DEFAULTS).tailWeights).toEqual([2, 1]);
  });

  describe("with half tails", () => {
    it("gives an even layout half tails exactly half a tail, and no end pins", () => {
      expect(planLayout({ type: "even", tails: 3, pinWidth: 10 }, halved(BOTH))).toEqual({
        pinWidths: [10, 10, 10, 10],
        tailWeights: [0.5, 1, 1, 1, 0.5],
        halfTails: BOTH,
        miterEdges: undefined,
      });
    });

    it("keeps the end pin at an edge without a half tail", () => {
      const bottom = planLayout({ type: "even", tails: 2, pinWidth: 10 }, halved(BOTTOM));
      expect(bottom).toEqual({
        pinWidths: [10, 10, 5],
        tailWeights: [0.5, 1, 1],
        halfTails: BOTTOM,
        miterEdges: undefined,
      });
      const top = planLayout({ type: "even", tails: 2, endPins: "full" }, halved(TOP));
      expect(top).toEqual({
        pinWidths: [8, 8, 8],
        tailWeights: [1, 1, 0.5],
        halfTails: TOP,
        miterEdges: undefined,
      });
    });

    it("gives a single tail two pins sloped on both sides", () => {
      const plan = planLayout({ type: "even", tails: 1, pinWidth: 10 }, halved(BOTH));
      expect(plan.pinWidths).toEqual([10, 10]);
      expect(plan.tailWeights).toEqual([0.5, 1, 0.5]);
    });

    it("gives a graduated half tail half the share of the tail beside it", () => {
      const plan = planLayout({ type: "graduated", tails: 3, ratio: 2 }, halved(BOTH));
      expect(plan.tailWeights).toEqual([0.5, 1, 0.5, 0.25, 0.125]);
      expect(plan.pinWidths).toEqual([8, 8, 8, 8]);
    });

    it("gives a random half tail half the share of the tail beside it", () => {
      const plan = planLayout(random(5), halved(BOTH));
      const full = plan.tailWeights.slice(1, -1);
      expect(full).toHaveLength(4);
      expect(plan.tailWeights[0]).toBe((full[0] ?? 0) / 2);
      expect(plan.tailWeights.at(-1)).toBe((full.at(-1) ?? 0) / 2);
      expect(plan.pinWidths).toHaveLength(5);
      for (const width of plan.pinWidths) {
        expect(width).toBeGreaterThanOrEqual(6);
        expect(width).toBeLessThanOrEqual(12);
      }
    });

    const crowded = (span: number): LayoutDefaults => ({
      ...halved(BOTH),
      span,
      tails: 4,
    });
    const tight = (seed: number): RandomLayout => ({
      type: "random",
      seed,
      pinWidthMin: 3,
      pinWidthMax: 3,
      variation: 0.95,
    });

    it("widens a random half tail too narrow to cut, and only as far as it must", () => {
      const raised = Array.from({ length: 40 }, (_, seed) => {
        const roomy = planLayout(tight(seed), crowded(1000));
        const plan = planLayout(tight(seed), crowded(40));
        expect(plan.pinWidths).toEqual(roomy.pinWidths);
        expect(plan.tailWeights.slice(1, -1)).toEqual(roomy.tailWeights.slice(1, -1));
        const widths = halfTailWidths(plan, 40);
        const changed = [0, plan.tailWeights.length - 1].filter(
          (index) => plan.tailWeights[index] !== roomy.tailWeights[index],
        );
        changed.forEach((index) => {
          expect(plan.tailWeights[index]).toBeGreaterThan(roomy.tailWeights[index] ?? 0);
          expect(widths[index === 0 ? 0 : 1]).toBeCloseTo(CONFIG.halfTailMinWidth, 9);
        });
        widths.forEach((width) => {
          expect(width).toBeGreaterThan(CONFIG.halfTailMinWidth - CONFIG.gapSlack);
        });
        return changed.length;
      });
      expect(raised).toContain(0);
      expect(raised).toContain(1);
      expect(raised).toContain(2);
    });

    it("leaves random half tails that are wide enough, or that the room can't hold", () => {
      const roomy = planLayout(tight(3), crowded(1000));
      const full = roomy.tailWeights.slice(1, -1);
      expect(roomy.tailWeights).toEqual(withHalfTailWeights(full, BOTH));
      expect(planLayout(tight(3), crowded(17)).tailWeights).toEqual(roomy.tailWeights);
      expect(planLayout(tight(3), crowded(15)).tailWeights).toEqual(roomy.tailWeights);
      expect(planLayout(tight(3), crowded(10)).tailWeights).toEqual(roomy.tailWeights);
    });

    it("weighs a custom layout's half tails at a half by default, or as given", () => {
      expect(planLayout({ type: "custom", pinWidths: [8, 8, 4] }, halved(BOTTOM))).toEqual({
        pinWidths: [8, 8, 4],
        tailWeights: [0.5, 1, 1],
        halfTails: BOTTOM,
        miterEdges: undefined,
      });
      const layout: CustomLayout = { type: "custom", pinWidths: [8, 8], tailWeights: [3, 1, 2] };
      expect(planLayout(layout, halved(BOTH)).tailWeights).toEqual([3, 1, 2]);
    });
  });
});

describe("with plain miters at the edges", () => {
  it("carries the miters, with half tails' weights and full pins beside them", () => {
    const mitered: LayoutDefaults = { ...DEFAULTS, halfTails: BOTH, miterEdges: { width: 5 } };
    expect(planLayout({ type: "even", tails: 2, pinWidth: 10 }, mitered)).toEqual({
      pinWidths: [10, 10, 10],
      tailWeights: [0.5, 1, 1, 0.5],
      halfTails: BOTH,
      miterEdges: { width: 5 },
    });
  });
});

describe("withHalfTailWeights", () => {
  it("adds half the weight beside each half tail", () => {
    expect(withHalfTailWeights([4, 2], NONE)).toEqual([4, 2]);
    expect(withHalfTailWeights([4, 2], BOTTOM)).toEqual([2, 4, 2]);
    expect(withHalfTailWeights([4, 2], TOP)).toEqual([4, 2, 1]);
    expect(withHalfTailWeights([4, 2], BOTH)).toEqual([2, 4, 2, 1]);
  });
});

describe("customTailWeights", () => {
  it("weighs full tails 1 and half tails a half", () => {
    expect(customTailWeights(3, NONE)).toEqual([1, 1]);
    expect(customTailWeights(3, BOTH)).toEqual([0.5, 1, 1, 0.5]);
  });
});

const SWEEP_JOINTS: ReadonlyArray<Joint> = [
  { type: "through" },
  { type: "half_blind", lap: inches(3 / 16) },
  { type: "mitered", top: inches(1 / 2), bottom: inches(1 / 2) },
  { type: "mitered", top: inches(1 / 2), bottom: inches(1 / 2), miterStyle: "half_tail" },
  { type: "mitered", bottom: inches(1 / 2), miterStyle: "half_tail" },
  { type: "mitered_half_blind" },
  {
    type: "mitered_half_blind",
    top: inches(1 / 2),
    bottom: inches(1 / 2),
    topStyle: "half_tail",
    bottomStyle: "half_tail",
  },
];
const SWEEP_END_PINS: ReadonlyArray<EndPinFields> = [
  { endPins: "half" },
  { endPins: "full" },
  { endPins: "custom", endPinWidth: inches(1 / 32) },
];

function sweepDesign(joint: Joint, width: number, proud: number, layout: RandomLayout): Design {
  const thickness = inches(3 / 4);
  return {
    units: "in",
    width: inches(width),
    proud: inches(proud),
    tailBoard: { thickness },
    pinBoard: { thickness },
    joint,
    layout,
  };
}

function widestEven(design: Design, layout: RandomLayout): Design {
  const defaults = jointLayoutDefaults(settle(design));
  const high = pinRange(layout, defaults).high;
  const endPinWidth = Math.max(high, endPinWidthOf(layout, defaults));
  return {
    ...design,
    layout: { type: "even", tails: layout.tails, pinWidth: high, endPins: "custom", endPinWidth },
  };
}

describe("random layouts the controls can set", () => {
  it("fit wherever even pins at the widest random pin fit", () => {
    const failures: Array<string> = [];
    let checked = 0;
    for (const joint of SWEEP_JOINTS) {
      for (const width of [3, 6, 12]) {
        for (const tails of [1, 2, 4, 7]) {
          for (const [min, max] of [
            [1 / 32, 1 / 32],
            [1 / 32, undefined],
            [1 / 32, 1 / 2],
            [undefined, undefined],
            [1 / 8, 1 / 4],
            [1 / 4, 1],
          ] as const) {
            for (const variation of [0, 0.5, 0.95]) {
              for (const ends of SWEEP_END_PINS) {
                for (const proud of nothingProud(joint) ? [0] : [0, 1 / 8]) {
                  for (const seed of [0, 1, 2, 3]) {
                    const layout: RandomLayout = {
                      type: "random",
                      tails,
                      seed,
                      pinWidthMin: min === undefined ? undefined : inches(min),
                      pinWidthMax: max === undefined ? undefined : inches(max),
                      variation,
                      ...ends,
                    };
                    const design = sweepDesign(joint, width, proud, layout);
                    if (evaluate(widestEven(design, layout)).kind === "failed") {
                      continue;
                    }
                    checked += 1;
                    const result = evaluate(design);
                    if (result.kind === "failed") {
                      failures.push(`${JSON.stringify(design)}: ${result.message}`);
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    expect(failures).toEqual([]);
    expect(checked).toBeGreaterThan(20000);
  });
});
