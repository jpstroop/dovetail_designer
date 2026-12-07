import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { NEXT_SCREEN } from "../../../src/ui/wizard/wizardState";
import { PREVIOUS_SCREEN } from "../../../src/ui/wizard/wizardState";
import { SCREEN_TITLES } from "../../../src/ui/wizard/wizardState";
import { SCREENS } from "../../../src/ui/wizard/wizardState";
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { wizardReducer } from "../../../src/ui/wizard/wizardState";

describe("wizard screens", () => {
  it("run joint, size and boards, layout, then name", () => {
    expect(SCREENS.map((screen) => SCREEN_TITLES[screen])).toEqual([
      "Joint",
      "Size and boards",
      "Layout",
      "Name",
    ]);
    expect(SCREENS.map((screen) => NEXT_SCREEN[screen])).toEqual([
      "size",
      "layout",
      "name",
      "name",
    ]);
    expect(SCREENS.map((screen) => PREVIOUS_SCREEN[screen])).toEqual([
      "joint",
      "joint",
      "size",
      "layout",
    ]);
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
