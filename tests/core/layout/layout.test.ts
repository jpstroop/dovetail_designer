import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { LAYOUT_LABELS } from "../../../src/core/layout/layout";
import { LAYOUT_TYPES } from "../../../src/core/layout/layout";
import { tailCount } from "../../../src/core/layout/layout";

describe("layout types", () => {
  it("label each type, the default first", () => {
    expect(LAYOUT_TYPES.map((type) => LAYOUT_LABELS[type])).toEqual([
      "Even",
      "Graduated",
      "Random",
      "Custom",
    ]);
  });
});

describe("tailCount", () => {
  it("counts a custom layout's tails, or takes the count set", () => {
    expect(tailCount({ type: "custom", pinWidths: [5, 5, 5] })).toBe(2);
    expect(tailCount({ type: "random", tails: 3 })).toBe(3);
    expect(tailCount({ type: "even" })).toBeUndefined();
  });
});
