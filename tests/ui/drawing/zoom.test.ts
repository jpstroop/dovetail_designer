import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Zoom } from "../../../src/ui/drawing/zoom";
import { FIT } from "../../../src/ui/drawing/zoom";
import { isClosest } from "../../../src/ui/drawing/zoom";
import { isFit } from "../../../src/ui/drawing/zoom";
import { viewFraction } from "../../../src/ui/drawing/zoom";
import { wheelFactor } from "../../../src/ui/drawing/zoom";
import { zoomBox } from "../../../src/ui/drawing/zoom";
import { zoomed } from "../../../src/ui/drawing/zoom";

const { step, max } = CONFIG.layoutZoom;
const BOX = { x: -10, y: -40, width: 200, height: 100 };

function stepsIn(count: number): Zoom {
  let zoom = FIT;
  for (let index = 0; index < count; index += 1) {
    zoom = zoomed(zoom, { type: "in" });
  }
  return zoom;
}

describe("zoomed", () => {
  it("steps in and out about the center, from the fit up to the closest zoom", () => {
    const once = zoomed(FIT, { type: "in" });
    expect(once).toEqual({ scale: step, u: 0.5, v: 0.5 });
    expect(zoomed(once, { type: "out" }).scale).toBeCloseTo(1);
    expect(zoomed(FIT, { type: "out" })).toEqual(FIT);
    const closest = stepsIn(20);
    expect(closest.scale).toBe(max);
    expect(isClosest(closest)).toBe(true);
    expect(isClosest(once)).toBe(false);
    expect(isFit(FIT)).toBe(true);
    expect(isFit(once)).toBe(false);
  });

  it("goes back to the fit", () => {
    expect(zoomed(stepsIn(3), { type: "fit" })).toBe(FIT);
  });

  it("keeps the point under the pointer where it is", () => {
    const before = stepsIn(1);
    const at = [0.2, 0.9] as const;
    const after = zoomed(before, { type: "zoom", factor: 2, at });
    const under = (zoom: Zoom): readonly [number, number] => {
      const view = zoomBox(BOX, zoom);
      return [view.x + at[0] * view.width, view.y + at[1] * view.height];
    };
    expect(after.scale).toBe(step * 2);
    expect(under(after)[0]).toBeCloseTo(under(before)[0]);
    expect(under(after)[1]).toBeCloseTo(under(before)[1]);
  });

  it("keeps the view inside the figure when zooming near an edge", () => {
    const zoom = zoomed(FIT, { type: "zoom", factor: 4, at: [0, 1] });
    expect(zoom).toEqual({ scale: 4, u: 0.125, v: 0.875 });
    const view = zoomBox(BOX, zoom);
    expect(view.x).toBeCloseTo(BOX.x);
    expect(view.y + view.height).toBeCloseTo(BOX.y + BOX.height);
  });

  it("pans with the pointer, and no further than the figure's edges", () => {
    const zoom = zoomed(FIT, { type: "zoom", factor: 2, at: [0.5, 0.5] });
    const moved = zoomed(zoom, { type: "pan", by: [0.1, -0.2] });
    expect(moved.u).toBeCloseTo(0.45);
    expect(moved.v).toBeCloseTo(0.6);
    expect(zoomed(zoom, { type: "pan", by: [5, -5] })).toEqual({ scale: 2, u: 0.25, v: 0.75 });
    expect(zoomed(FIT, { type: "pan", by: [0.3, 0.3] })).toEqual(FIT);
  });
});

describe("zoomBox", () => {
  it("is the whole box at the fit and a part of it zoomed in", () => {
    expect(zoomBox(BOX, FIT)).toEqual(BOX);
    expect(zoomBox(BOX, { scale: 4, u: 0.25, v: 0.5 })).toEqual({
      x: 15,
      y: -2.5,
      width: 50,
      height: 25,
    });
  });
});

describe("viewFraction", () => {
  it("finds a point in a view that fills its rectangle", () => {
    const rect = { left: 10, top: 20, width: 400, height: 200 };
    expect(viewFraction(110, 70, rect, 2)).toEqual([0.25, 0.25]);
  });

  it("allows for the space beside a view narrower or shorter than its rectangle", () => {
    const tall = { left: 0, top: 0, width: 400, height: 400 };
    expect(viewFraction(200, 100, tall, 2)).toEqual([0.5, 0]);
    const wide = { left: 0, top: 0, width: 400, height: 100 };
    expect(viewFraction(150, 50, wide, 1)).toEqual([0, 0.5]);
  });
});

describe("wheelFactor", () => {
  it("zooms in for a pinch or a scroll up, and out for the other way", () => {
    expect(wheelFactor(0, false)).toBe(1);
    expect(wheelFactor(-100, false)).toBeGreaterThan(1);
    expect(wheelFactor(100, false)).toBeLessThan(1);
    expect(wheelFactor(-3, true)).toBeCloseTo(wheelFactor(-3 * CONFIG.layoutZoom.wheelLine, false));
  });
});
