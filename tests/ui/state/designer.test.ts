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
    expect(START.width).toBeCloseTo(152.4);
    expect(INITIAL_STATE.marking).toBe("dimensions");
    expect(INITIAL_STATE.message).toBeUndefined();
  });
});

describe("designerReducer", () => {
  const state = INITIAL_STATE;

  it("replaces the design", () => {
    const design = newDesign(100, "mm");
    expect(designerReducer(state, { type: "design", design }).design).toBe(design);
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
