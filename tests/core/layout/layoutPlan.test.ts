import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { CustomLayout } from "../../../src/core/layout/layout";
import type { RandomLayout } from "../../../src/core/layout/layout";
import type { LayoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { planLayout } from "../../../src/core/layout/layoutPlan";

const DEFAULTS: LayoutDefaults = { tails: 5, pinWidth: 8, units: "mm" };

describe("planLayout", () => {
  it("gives an even layout equal pins and tails", () => {
    expect(planLayout({ type: "even", tails: 3, pinWidth: 10 }, DEFAULTS)).toEqual({
      pinWidths: [5, 10, 10, 5],
      tailWeights: [1, 1, 1],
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
    });
  });

  it("grows graduated tails toward the bottom", () => {
    const plan = planLayout({ type: "graduated", tails: 3, pinWidth: 10, ratio: 2 }, DEFAULTS);
    expect(plan.tailWeights).toEqual([4, 2, 1]);
    expect(plan.pinWidths).toEqual([5, 10, 10, 5]);
  });

  it("grades by 1.25 by default", () => {
    expect(planLayout({ type: "graduated", tails: 2, pinWidth: 10 }, DEFAULTS).tailWeights).toEqual(
      [1.25, 1],
    );
    const weights = planLayout({ type: "graduated" }, DEFAULTS).tailWeights;
    [4, 3, 2, 1, 0].forEach((power, index) => {
      expect(weights[index]).toBeCloseTo(1.25 ** power, 12);
    });
  });

  it("makes London pins a quarter inch with full end pins", () => {
    expect(planLayout({ type: "london", tails: 3 }, DEFAULTS)).toEqual({
      pinWidths: [6.35, 6.35, 6.35, 6.35],
      tailWeights: [1, 1, 1],
    });
    const given = planLayout({ type: "london", pinWidth: 4 }, DEFAULTS);
    expect(given.pinWidths).toEqual([4, 4, 4, 4, 4, 4]);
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

  it("makes custom tails equal by default", () => {
    expect(planLayout({ type: "custom", pinWidths: [4, 8, 4] }, DEFAULTS)).toEqual({
      pinWidths: [4, 8, 4],
      tailWeights: [1, 1],
    });
  });

  it("keeps custom weights", () => {
    const layout: CustomLayout = { type: "custom", pinWidths: [4, 8, 4], tailWeights: [2, 1] };
    expect(planLayout(layout, DEFAULTS).tailWeights).toEqual([2, 1]);
  });
});
