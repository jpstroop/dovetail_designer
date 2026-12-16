import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { pageFit } from "../../../src/core/print/pageFit";
import { scaleNote } from "../../../src/core/print/pageFit";

const { portrait: PORTRAIT, landscape: LANDSCAPE } = CONFIG.print.area;

describe("pageFit", () => {
  it("shrinks a drawing too big for the page until all of it fits", () => {
    const { width, height } = PORTRAIT;
    const { orientation, scale } = pageFit({ width, height: height * 1.25 });
    expect(orientation).toBe("portrait");
    expect(scale).toBeCloseTo(0.8, 9);
  });

  it("stays at full size up to the page's own size, and shrinks just past it", () => {
    const { width, height } = PORTRAIT;
    expect(pageFit({ width: 10, height: 10 }).scale).toBe(1);
    expect(pageFit({ width, height }).scale).toBe(1);
    expect(pageFit({ width, height: height + 0.01 }).scale).toBeLessThan(1);
  });

  it("turns to landscape only when the drawing prints larger that way", () => {
    const { width, height } = LANDSCAPE;
    expect(pageFit({ width, height })).toEqual({ orientation: "landscape", scale: 1 });
    expect(pageFit({ width: PORTRAIT.width, height }).orientation).toBe("portrait");
    expect(pageFit({ width: width * 2, height: width * 2 }).orientation).toBe("portrait");
  });
});

describe("scaleNote", () => {
  it("says when the drawing is full size, and otherwise its scale and not to trace it", () => {
    expect(scaleNote(1)).toBe("Full size.");
    expect(scaleNote(0.8)).toBe("Scale: 80%. Use the measurements, don’t trace.");
  });

  it("never rounds a shrunk drawing's scale up to full size", () => {
    expect(scaleNote(0.9999)).toBe("Scale: 99%. Use the measurements, don’t trace.");
  });

  it("gives the scale to two figures, so that a tiny one never reads as 0%", () => {
    expect(scaleNote(0.286)).toMatch(/^Scale: 29%\./);
    expect(scaleNote(0.0637)).toMatch(/^Scale: 6\.4%\./);
    expect(scaleNote(0.00237)).toMatch(/^Scale: 0\.24%\./);
  });
});
