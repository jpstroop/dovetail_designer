import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { designName } from "../../../src/core/design/designName";
import { tailCount } from "../../../src/core/design/designName";
import { suggestions } from "../../../src/core/design/suggestions";
import { inches } from "../../support/makeDesign";

describe("designName", () => {
  it("names a design after its joint and its suggested tails", () => {
    const design = newDesign(inches(6), "in");
    expect(designName(design)).toBe(`Through, ${suggestions(design).tails} tails`);
  });

  it("uses the tails set, and one tail is singular", () => {
    const design = newDesign(inches(6), "in");
    const one = { ...design, layout: { type: "even", tails: 1 } } as const;
    expect(designName(one)).toBe("Through, 1 tail");
    const mitered = {
      ...design,
      joint: { type: "mitered_half_blind" },
      layout: { type: "even", tails: 4 },
    } as const;
    expect(designName(mitered)).toBe("Mitered half-blind, 4 tails");
  });

  it("counts a custom layout's tails between its pins", () => {
    const design = newDesign(inches(6), "in");
    const custom = { ...design, layout: { type: "custom", pinWidths: [5, 5, 5, 5] } } as const;
    expect(designName(custom)).toBe("Through, 3 tails");
  });
});

describe("tailCount", () => {
  it("counts the tails set, a custom layout's, or the suggested number", () => {
    const design = newDesign(inches(6), "in");
    expect(tailCount(design)).toBe(suggestions(design).tails);
    expect(tailCount({ ...design, layout: { type: "random", tails: 2 } })).toBe(2);
    expect(tailCount({ ...design, layout: { type: "custom", pinWidths: [5, 5] } })).toBe(1);
  });
});
