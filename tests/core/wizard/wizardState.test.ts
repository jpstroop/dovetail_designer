import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { nextScreen } from "../../../src/core/wizard/wizardState";
import { previousScreen } from "../../../src/core/wizard/wizardState";
import { SCREEN_TITLES } from "../../../src/core/wizard/wizardState";
import { WIZARD_SCREENS } from "../../../src/core/wizard/wizardState";
import { startWizard } from "../../../src/core/wizard/wizardState";
import { wizardName } from "../../../src/core/wizard/wizardState";
import { wizardReducer } from "../../../src/core/wizard/wizardState";

describe("wizard screens", () => {
  it("run joint, size and boards, layout, then name", () => {
    expect(WIZARD_SCREENS.map((screen) => SCREEN_TITLES[screen])).toEqual([
      "Joint",
      "Size and boards",
      "Layout",
      "Name",
    ]);
    expect(WIZARD_SCREENS.map(nextScreen)).toEqual(["size", "layout", "name", "name"]);
    expect(WIZARD_SCREENS.map(previousScreen)).toEqual(["joint", "joint", "size", "layout"]);
  });
});

describe("wizardReducer", () => {
  it("starts at the joint from a new design of the same width and units", () => {
    const start = startWizard({ ...newDesign(100, "mm"), slope: 5 });
    expect(start).toEqual({ screen: "joint", design: newDesign(100, "mm"), name: undefined });
  });

  it("keeps the design, a name typed and the screen", () => {
    const start = startWizard(newDesign(100, "mm"));
    const design = newDesign(200, "mm");
    expect(wizardReducer(start, { type: "design", design }).design).toBe(design);
    expect(wizardReducer(start, { type: "name", name: "Box" }).name).toBe("Box");
    expect(wizardReducer(start, { type: "go", screen: "layout" }).screen).toBe("layout");
  });
});

describe("wizardName", () => {
  it("offers a name from the joint until one is typed", () => {
    const start = startWizard(newDesign(100, "mm"));
    expect(wizardName(start)).toMatch(/^Through, \d+ tails?$/);
    expect(wizardName({ ...start, name: "Box" })).toBe("Box");
    expect(wizardName({ ...start, name: "" })).toBe("");
  });
});
