import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { startWizard } from "../../../src/core/wizard/wizardState";
import { newDesignReducer } from "../../../src/ui/wizard/newDesignState";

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
