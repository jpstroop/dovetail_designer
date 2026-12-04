import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { CustomLayout } from "../../../src/core/layout/layout";
import { withPinWidth } from "../../../src/ui/controls/customLayout";
import { withTailAdded } from "../../../src/ui/controls/customLayout";
import { withTailRemoved } from "../../../src/ui/controls/customLayout";
import { withTailWeight } from "../../../src/ui/controls/customLayout";

const layout: CustomLayout = { type: "custom", pinWidths: [5, 10, 5] };

describe("custom layout edits", () => {
  it("changes one pin", () => {
    expect(withPinWidth(layout, 1, 8).pinWidths).toEqual([5, 8, 5]);
  });

  it("sets a weight, and drops the weights once all are the suggestion", () => {
    const weighted = withTailWeight(layout, 1, 2, 1);
    expect(weighted.tailWeights).toEqual([1, 2]);
    expect(withTailWeight(weighted, 1, undefined, 1).tailWeights).toBeUndefined();
    expect(withTailWeight(weighted, 0, 3, 1).tailWeights).toEqual([3, 2]);
  });

  it("adds a tail at the top", () => {
    expect(withTailAdded(layout, 9, 1)).toEqual({ type: "custom", pinWidths: [5, 10, 9, 5] });
    const weighted = { ...layout, tailWeights: [1, 2] };
    expect(withTailAdded(weighted, 9, 1).tailWeights).toEqual([1, 2, 1]);
  });

  it("removes the top tail but keeps the last one", () => {
    expect(withTailRemoved({ ...layout, tailWeights: [1, 2] })).toEqual({
      type: "custom",
      pinWidths: [5, 5],
      tailWeights: [1],
    });
    expect(withTailRemoved(layout).tailWeights).toBeUndefined();
    const single: CustomLayout = { type: "custom", pinWidths: [5, 5] };
    expect(withTailRemoved(single)).toBe(single);
  });
});
