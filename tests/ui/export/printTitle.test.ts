import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { printTitle } from "../../../src/ui/export/printTitle";

describe("printTitle", () => {
  it("names the printed page after the design", () => {
    const design = { ...newDesign(152.4, "in"), joint: { type: "half_blind", lap: 4 } } as const;
    expect(printTitle(design)).toBe("half-blind-even-6in-layout");
  });
});
