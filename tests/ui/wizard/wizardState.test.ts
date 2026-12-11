import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { newDesignReducer } from "../../../src/ui/wizard/wizardState";
import { nextScreen } from "../../../src/ui/wizard/wizardState";
import { previousScreen } from "../../../src/ui/wizard/wizardState";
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
    expect(SCREENS.map(nextScreen)).toEqual(["size", "layout", "name", "name"]);
    expect(SCREENS.map(previousScreen)).toEqual(["joint", "joint", "size", "layout"]);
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

describe("newDesignReducer", () => {
  const from = newDesign(203.2, "mm");

  it("starts the wizard afresh from a design, even over one open", () => {
    const started = newDesignReducer(undefined, { type: "start", design: from });
    expect(started).toEqual(startWizard(from));
    const moved = newDesignReducer(started, { type: "go", screen: "layout" });
    expect(newDesignReducer(moved, { type: "start", design: from })).toEqual(startWizard(from));
  });

  it("applies each change to the wizard as it stands", () => {
    const started = newDesignReducer(undefined, { type: "start", design: from });
    const named = newDesignReducer(started, { type: "name", name: "Drawer" });
    const moved = newDesignReducer(named, { type: "go", screen: "size" });
    expect(moved).toEqual({ ...startWizard(from), name: "Drawer", screen: "size" });
    const wider = newDesign(304.8, "mm");
    expect(newDesignReducer(moved, { type: "design", design: wider })?.design).toBe(wider);
  });

  it("closes the wizard, and changes nothing with none open", () => {
    const started = newDesignReducer(undefined, { type: "start", design: from });
    expect(newDesignReducer(started, { type: "close" })).toBeUndefined();
    expect(newDesignReducer(undefined, { type: "go", screen: "name" })).toBeUndefined();
    expect(newDesignReducer(undefined, { type: "name", name: "Box" })).toBeUndefined();
    expect(newDesignReducer(undefined, { type: "design", design: from })).toBeUndefined();
  });
});
