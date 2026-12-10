import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { SliderRange } from "../../../src/ui/controls/sliders";
import { SLIDERS } from "../../../src/ui/controls/sliders";

describe("SLIDERS", () => {
  it("runs every slider upward in whole steps", () => {
    const { slope, tails, ratio, seed, variation, tailWeight, ...lengths } = SLIDERS;
    const ranges: ReadonlyArray<SliderRange> = [
      slope,
      tails,
      ratio,
      seed,
      variation,
      tailWeight,
      ...Object.values(lengths).flatMap((length) => [length.in, length.mm]),
    ];
    for (const { min, max, step } of ranges) {
      expect(max).toBeGreaterThan(min);
      expect(Math.abs(Math.round((max - min) / step) * step - (max - min))).toBeLessThan(1e-9);
    }
  });
});
