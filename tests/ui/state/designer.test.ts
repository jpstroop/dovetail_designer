import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { serializeDocument } from "../../../src/core/document/writeDocument";
import { designerReducer } from "../../../src/ui/state/designer";
import { initialState } from "../../../src/ui/state/designer";
import { START } from "../../../src/ui/state/designer";

describe("initialState", () => {
  it("starts from the saved design, or a 6″ through joint", () => {
    expect(initialState(undefined).design).toEqual(START);
    expect(START.width).toBeCloseTo(152.4);
    const saved = newDesign(100, "mm");
    const state = initialState(saved);
    expect(state.design).toBe(saved);
    expect(state.marking).toBe("dimensions");
    expect(state.message).toBeUndefined();
  });
});

describe("designerReducer", () => {
  const state = initialState(undefined);

  it("replaces the design", () => {
    const design = newDesign(100, "mm");
    expect(designerReducer(state, { type: "design", design }).design).toBe(design);
  });

  it("opens a document, or says why it can't", () => {
    const text = serializeDocument(newDesign(100, "mm"));
    const opened = designerReducer(state, { type: "open", text, name: "box.json" });
    expect(opened.design).toEqual(newDesign(100, "mm"));
    expect(opened.message).toEqual({ text: "Opened box.json.", error: false });
    const bad = designerReducer(state, { type: "open", text: "{}", name: "bad.json" });
    expect(bad.design).toBe(state.design);
    expect(bad.message?.error).toBe(true);
    expect(bad.message?.text).toMatch(/^Could not open bad\.json: format: expected/);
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
