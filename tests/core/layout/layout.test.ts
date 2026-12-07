import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { LAYOUT_LABELS } from "../../../src/core/layout/layout";
import { LAYOUT_TYPES } from "../../../src/core/layout/layout";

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
