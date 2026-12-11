import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { CornerScene } from "../../../src/ui/view3d/cornerScene";
import { CORNER_VIEW_START } from "../../../src/ui/view3d/cornerViewState";
import { cornerViewReducer } from "../../../src/ui/view3d/cornerViewState";

const scene: CornerScene = {
  show: () => undefined,
  setApart: () => undefined,
  setHidden: () => undefined,
  resetView: () => undefined,
  dispose: () => undefined,
};

describe("cornerViewReducer", () => {
  it("starts with no scene, the boards together and both shown", () => {
    expect(CORNER_VIEW_START).toEqual({
      scene: undefined,
      unsupported: false,
      apart: false,
      hidden: { pin: false, tail: false },
    });
  });

  it("keeps the scene made for the canvas and lets it go", () => {
    const attached = cornerViewReducer(CORNER_VIEW_START, { type: "attached", scene });
    expect(attached.scene).toBe(scene);
    expect(cornerViewReducer(attached, { type: "detached" }).scene).toBeUndefined();
  });

  it("says when the browser has no WebGL", () => {
    const state = cornerViewReducer(CORNER_VIEW_START, { type: "unsupported" });
    expect(state).toEqual({ ...CORNER_VIEW_START, unsupported: true });
  });

  it("takes the boards apart and puts them together", () => {
    const apart = cornerViewReducer(CORNER_VIEW_START, { type: "apart" });
    expect(apart.apart).toBe(true);
    expect(cornerViewReducer(apart, { type: "apart" }).apart).toBe(false);
  });

  it("hides one board and shows it again, leaving the other", () => {
    const hidden = cornerViewReducer(CORNER_VIEW_START, { type: "hidden", board: "pin" });
    expect(hidden.hidden).toEqual({ pin: true, tail: false });
    expect(CORNER_VIEW_START.hidden).toEqual({ pin: false, tail: false });
    expect(cornerViewReducer(hidden, { type: "hidden", board: "pin" }).hidden).toEqual({
      pin: false,
      tail: false,
    });
  });

  it("keeps the boards as they are while scenes come and go", () => {
    const set = cornerViewReducer(cornerViewReducer(CORNER_VIEW_START, { type: "apart" }), {
      type: "hidden",
      board: "tail",
    });
    const next = cornerViewReducer(cornerViewReducer(set, { type: "detached" }), {
      type: "attached",
      scene,
    });
    expect(next).toEqual({ ...set, scene });
  });
});
