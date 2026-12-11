import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { designerReducer } from "../../../src/ui/state/designer";
import { DESIGNER_START } from "../../../src/ui/state/designer";
import { START } from "../../../src/ui/state/designer";
import { welcomes } from "../../../src/ui/state/designer";

describe("DESIGNER_START", () => {
  it("starts from a 6″ through joint", () => {
    const start = DESIGNER_START;
    expect(start.design).toBe(START);
    expect(start.shown).toBe(0);
    expect(START.width).toBeCloseTo(152.4);
    expect(START.units).toBe("in");
    expect(start.marking).toBe("dimensions");
    expect(start.message).toBeUndefined();
  });
});

describe("welcomes", () => {
  const started = designerReducer(DESIGNER_START, { type: "open", design: START });

  it("welcomes once storage is ready with the untitled design it started with", () => {
    expect(welcomes(started, true, undefined)).toBe(true);
    expect(welcomes(started, false, undefined)).toBe(false);
  });

  it("doesn't welcome when a saved design opened or the one open was saved", () => {
    expect(welcomes(started, true, "saved")).toBe(false);
  });

  it("doesn't welcome before storage opens a design, or after another opens", () => {
    expect(welcomes(DESIGNER_START, true, undefined)).toBe(false);
    const again = designerReducer(started, { type: "open", design: START });
    expect(welcomes(again, true, undefined)).toBe(false);
  });

  it("keeps welcoming while the design it started with is changed", () => {
    const changed = designerReducer(started, { type: "design", design: newDesign(100, "mm") });
    expect(welcomes(changed, true, undefined)).toBe(true);
  });
});

describe("designerReducer", () => {
  const state = DESIGNER_START;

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
