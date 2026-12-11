import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { designerReducer } from "../../../src/ui/state/designer";
import { INITIAL_STATE } from "../../../src/ui/state/designer";
import { START } from "../../../src/ui/state/designer";

describe("INITIAL_STATE", () => {
  it("starts from a 6″ through joint", () => {
    expect(INITIAL_STATE.design).toBe(START);
    expect(INITIAL_STATE.shown).toBe(0);
    expect(START.width).toBeCloseTo(152.4);
    expect(START.units).toBe("in");
    expect(INITIAL_STATE.marking).toBe("dimensions");
    expect(INITIAL_STATE.message).toBeUndefined();
  });
});

describe("designerReducer", () => {
  const state = INITIAL_STATE;

  it("replaces the design", () => {
    const design = newDesign(100, "mm");
    const changed = designerReducer(state, { type: "design", design });
    expect(changed.design).toBe(design);
    expect(changed.shown).toBe(0);
  });

  it("opens another design, counting it", () => {
    const design = newDesign(100, "mm");
    const opened = designerReducer(state, { type: "open", design });
    expect(opened.design).toBe(design);
    expect(designerReducer(opened, { type: "open", design }).shown).toBe(2);
  });

  it("sets and clears the message", () => {
    const message = { text: "Hi", error: false };
    const shown = designerReducer(state, { type: "message", message });
    expect(shown.message).toBe(message);
    expect(designerReducer(shown, { type: "message", message: undefined }).message).toBeUndefined();
  });

  it("chooses what the drawing marks", () => {
    const distances = designerReducer(state, { type: "marking", marking: "distances" });
    expect(distances.marking).toBe("distances");
    expect(designerReducer(distances, { type: "marking", marking: "none" }).marking).toBe("none");
  });
});
