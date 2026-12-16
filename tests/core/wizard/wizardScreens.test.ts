import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { evaluate } from "../../../src/core/evaluate";
import { NAME_LABEL } from "../../../src/core/wizard/wizardScreens";
import { WIZARD_NOTE } from "../../../src/core/wizard/wizardScreens";
import { WIZARD_TITLE } from "../../../src/core/wizard/wizardScreens";
import { canGoOn } from "../../../src/core/wizard/wizardScreens";
import { layoutProblem } from "../../../src/core/wizard/wizardScreens";
import { screenHeading } from "../../../src/core/wizard/wizardScreens";
import { answerNumber } from "../../../src/core/wizard/answer";
import { screenQuestions } from "../../../src/core/wizard/wizardScreens";
import { WIZARD_SCREENS } from "../../../src/core/wizard/wizardState";
import { inches } from "../../support/makeDesign";
import { labelsOf } from "../../support/offered";
import { offered } from "../../support/offered";

const START = newDesign(inches(6), "in");
const TOO_MANY: Design = { ...START, layout: { type: "even", tails: 40 } };

function labels(screen: (typeof WIZARD_SCREENS)[number], design: Design): ReadonlyArray<string> {
  return labelsOf(screenQuestions(screen, design, offered(design)));
}

describe("the wizard's wording", () => {
  it("titles the wizard, its note, each step and the name", () => {
    expect(WIZARD_TITLE).toBe("New design");
    expect(WIZARD_NOTE).toBe(
      "Note: this dialog will help you get started. Everything can be changed later.",
    );
    expect(WIZARD_SCREENS.map(screenHeading)).toEqual([
      "Step 1 of 4: Joint",
      "Step 2 of 4: Size and boards",
      "Step 3 of 4: Layout",
      "Step 4 of 4: Name",
    ]);
    expect(NAME_LABEL).toBe("Name");
  });
});

describe("screenQuestions", () => {
  it("asks the units, the joint type, its sizes, then the proud and any chamfer", () => {
    expect(labels("joint", START)).toEqual(["Units", "Joint type", "Proud"]);
    const lapped: Design = { ...START, joint: { type: "half_blind", lap: 5 } };
    expect(labels("joint", lapped)).toEqual(["Units", "Joint type", "Lap"]);
    expect(labels("joint", { ...START, proud: 1 })).toEqual([
      "Units",
      "Joint type",
      "Proud",
      "Chamfer",
    ]);
    expect(labels("joint", { ...START, proud: 0, chamfer: 1 })).toEqual([
      "Units",
      "Joint type",
      "Proud",
    ]);
  });

  it("reads the first lengths in the units chosen before them", () => {
    const [units] = screenQuestions("joint", START, offered(START));
    if (units?.kind !== "choice") {
      throw new Error("Expected the units first.");
    }
    const metric = units.choices.find(({ value }) => value === "mm")?.choose();
    expect(metric).toEqual({ ...START, units: "mm" });
    const design = metric ?? START;
    const proud = screenQuestions("joint", design, offered(design)).at(-1);
    if (proud?.kind !== "number") {
      throw new Error("Expected the proud last.");
    }
    expect(answerNumber(proud, "2", design.units)).toEqual({
      kind: "taken",
      design: { ...START, units: "mm", proud: 2 },
    });
  });

  it("asks the size and boards, the layout, and nothing beside the name", () => {
    expect(labels("size", START)).toEqual([
      "Width",
      "Tail board thickness",
      "Tail board wood",
      "Pin board thickness",
      "Pin board wood",
      "Slope",
    ]);
    expect(labels("layout", START)).toEqual([
      "Layout type",
      "Tails",
      "Pin width at baseline",
      "End pins",
    ]);
    expect(labels("name", START)).toEqual([]);
  });
});

describe("canGoOn", () => {
  it("goes on from the joint and size always, and from the layout once the design works", () => {
    const failed = evaluate(TOO_MANY);
    expect(failed.kind).toBe("failed");
    expect(canGoOn("joint", failed, "")).toBe(true);
    expect(canGoOn("size", failed, "")).toBe(true);
    expect(canGoOn("layout", failed, "Box")).toBe(false);
    expect(canGoOn("layout", evaluate(START), "")).toBe(true);
  });

  it("goes on from the name only with a name given", () => {
    const works = evaluate(START);
    expect(canGoOn("name", works, "Box")).toBe(true);
    expect(canGoOn("name", works, "  ")).toBe(false);
  });
});

describe("layoutProblem", () => {
  it("says why the layout doesn't work yet, and nothing once it does", () => {
    const failed = evaluate(TOO_MANY);
    if (failed.kind !== "failed") {
      throw new Error("Expected a design that fails.");
    }
    const message = failed.message;
    expect(layoutProblem(failed)).toBe(
      `This design doesn’t work yet: ${message.charAt(0).toUpperCase()}${message.slice(1)}.`,
    );
    expect(layoutProblem(evaluate(START))).toBeUndefined();
  });
});
