import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { spread } from "../../../src/core/drawing/ordinates";

describe("spread", () => {
  const heights = (targets: ReadonlyArray<number>): ReadonlyArray<number> =>
    spread(targets, (target) => target, 1).map(([, at]) => at);

  it("keeps labels that have room", () => {
    expect(heights([0, 5])).toEqual([0, 5]);
  });

  it("centers crowded labels on where they want to be", () => {
    const result = heights([0, 0.5, 1, 5]);
    [-0.5, 0.5, 1.5, 5].forEach((expected, index) => {
      expect(result[index]).toBeCloseTo(expected, 12);
    });
  });

  it("keeps each label with its item", () => {
    expect(spread(["a", "b"], (item) => (item === "a" ? 0 : 0.2), 1).map(([item]) => item)).toEqual(
      ["a", "b"],
    );
  });
});
