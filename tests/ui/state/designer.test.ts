import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { designerReducer } from "../../../src/ui/state/designer";
import { designerStart } from "../../../src/ui/state/designer";
import { START } from "../../../src/ui/state/designer";
import { welcomes } from "../../../src/ui/state/designer";

describe("designerStart", () => {
  it("starts from a 6″ through joint in the theme given", () => {
    const start = designerStart("light");
    expect(start.design).toBe(START);
    expect(start.shown).toBe(0);
    expect(START.width).toBeCloseTo(152.4);
    expect(START.units).toBe("in");
    expect(start.marking).toBe("dimensions");
    expect(start.message).toBeUndefined();
    expect(start.theme).toBe("light");
  });
});

describe("welcomes", () => {
  const started = designerReducer(designerStart("dark"), { type: "open", design: START });

  it("welcomes once storage is ready with the untitled design it started with", () => {
    expect(welcomes(started, true, undefined)).toBe(true);
    expect(welcomes(started, false, undefined)).toBe(false);
  });

  it("doesn't welcome when a saved design opened or the one open was saved", () => {
    expect(welcomes(started, true, "saved")).toBe(false);
  });

  it("doesn't welcome before storage opens a design, or after another opens", () => {
    expect(welcomes(designerStart("dark"), true, undefined)).toBe(false);
    const again = designerReducer(started, { type: "open", design: START });
    expect(welcomes(again, true, undefined)).toBe(false);
  });

  it("keeps welcoming while the design it started with is changed", () => {
    const changed = designerReducer(started, { type: "design", design: newDesign(100, "mm") });
    expect(welcomes(changed, true, undefined)).toBe(true);
  });
});

describe("designerReducer", () => {
  const state = designerStart("dark");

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

  it("switches the theme", () => {
    const light = designerReducer(state, { type: "theme", theme: "light" });
    expect(light.theme).toBe("light");
    expect(designerReducer(light, { type: "theme", theme: "dark" }).theme).toBe("dark");
  });
});
