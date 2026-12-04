import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { HalfTails } from "../../../src/core/joint/halfTails";
import type { CustomLayout } from "../../../src/core/layout/layout";
import { withPinWidth } from "../../../src/ui/controls/customLayout";
import { withTailAdded } from "../../../src/ui/controls/customLayout";
import { withTailRemoved } from "../../../src/ui/controls/customLayout";
import { withTailWeight } from "../../../src/ui/controls/customLayout";

const layout: CustomLayout = { type: "custom", pinWidths: [5, 10, 5] };
const NONE: HalfTails = { bottom: false, top: false };
const BOTH: HalfTails = { bottom: true, top: true };

describe("custom layout edits", () => {
  it("changes one pin", () => {
    expect(withPinWidth(layout, 1, 8).pinWidths).toEqual([5, 8, 5]);
  });

  it("sets a weight, and drops the weights once all are the suggestion", () => {
    const weighted = withTailWeight(layout, 1, 2, [1, 1]);
    expect(weighted.tailWeights).toEqual([1, 2]);
    expect(withTailWeight(weighted, 1, undefined, [1, 1]).tailWeights).toBeUndefined();
    expect(withTailWeight(weighted, 0, 3, [1, 1]).tailWeights).toEqual([3, 2]);
  });

  it("puts a half tail's weight back to its own suggestion", () => {
    const halves: CustomLayout = { type: "custom", pinWidths: [10, 10] };
    const weighted = withTailWeight(halves, 0, 2, [0.5, 1, 0.5]);
    expect(weighted.tailWeights).toEqual([2, 1, 0.5]);
    expect(withTailWeight(weighted, 0, undefined, [0.5, 1, 0.5]).tailWeights).toBeUndefined();
  });

  it("keeps weights beyond the suggestions as they are", () => {
    const stale: CustomLayout = { ...layout, tailWeights: [1, 1, 3] };
    expect(withTailWeight(stale, 2, undefined, [1, 1]).tailWeights).toEqual([1, 1, 3]);
  });

  it("adds a tail at the top", () => {
    expect(withTailAdded(layout, 9, 1, NONE)).toEqual({ type: "custom", pinWidths: [5, 10, 9, 5] });
    const weighted = { ...layout, tailWeights: [1, 2] };
    expect(withTailAdded(weighted, 9, 1, NONE).tailWeights).toEqual([1, 2, 1]);
  });

  it("adds a tail below a top half tail", () => {
    const halves: CustomLayout = {
      type: "custom",
      pinWidths: [10, 10],
      tailWeights: [0.5, 2, 0.5],
    };
    expect(withTailAdded(halves, 9, 1, BOTH)).toEqual({
      type: "custom",
      pinWidths: [10, 9, 10],
      tailWeights: [0.5, 2, 1, 0.5],
    });
  });

  it("removes the top tail but keeps the last one", () => {
    expect(withTailRemoved({ ...layout, tailWeights: [1, 2] }, NONE)).toEqual({
      type: "custom",
      pinWidths: [5, 5],
      tailWeights: [1],
    });
    expect(withTailRemoved(layout, NONE).tailWeights).toBeUndefined();
    const single: CustomLayout = { type: "custom", pinWidths: [5, 5] };
    expect(withTailRemoved(single, NONE)).toBe(single);
  });

  it("removes the top full tail and keeps the half tails", () => {
    const halves: CustomLayout = {
      type: "custom",
      pinWidths: [10, 9, 10],
      tailWeights: [0.5, 2, 1, 0.5],
    };
    expect(withTailRemoved(halves, BOTH)).toEqual({
      type: "custom",
      pinWidths: [10, 10],
      tailWeights: [0.5, 2, 0.5],
    });
  });
});
