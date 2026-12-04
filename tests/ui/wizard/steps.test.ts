import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { wizardSteps } from "../../../src/ui/wizard/steps";
import { inches } from "../../makeDesign";

describe("wizardSteps", () => {
  it("asks the basic, joint and layout questions, shows the layout, then stops without proud", () => {
    const ids = wizardSteps(newDesign(inches(6), "in")).map((step) => step.id);
    expect(ids).toEqual([
      "units",
      "width",
      "tail-thickness",
      "tail-wood",
      "pin-thickness",
      "pin-wood",
      "slope",
      "joint-type",
      "proud",
      "layout-type",
      "tails",
      "pin-width",
      "end-pins",
      "summary",
    ]);
  });

  it("asks only what applies: colors, the lap and a chamfer", () => {
    const design = {
      ...newDesign(inches(6), "in"),
      tailBoard: { species: "#123456" },
      joint: { type: "half_blind", lap: 4 },
      proud: 1,
    } as const;
    const ids = wizardSteps(design).map((step) => step.id);
    expect(ids).toContain("tail-color");
    expect(ids).not.toContain("pin-color");
    expect(ids).toContain("lap");
    expect(ids.at(-1)).toBe("chamfer");
  });

  it("offers no chamfer for a design that doesn't fit", () => {
    const design = { ...newDesign(inches(1 / 4), "in"), proud: 1 };
    const chamfer = wizardSteps(design).at(-1);
    expect(chamfer?.kind === "text" && chamfer.initial(design)).toBe("0");
  });
});
