import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { MARKINGS } from "../../../src/core/drawing/marks";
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
  it("says only 1:1 at full size, whatever the marking", () => {
    for (const marking of MARKINGS) {
      expect(scaleNote(1, marking), marking).toBe("Scale: 1:1.");
    }
  });

  it("says the ratio and not to trace a shrunk drawing, with measurements only if it has them", () => {
    expect(MARKINGS.map((marking) => [marking, scaleNote(1 / 1.72, marking)])).toEqual([
      ["none", "Scale: 1:1.72. Don’t trace."],
      ["dimensions", "Scale: 1:1.72. Use the measurements, don’t trace."],
      ["distances", "Scale: 1:1.72. Use the measurements, don’t trace."],
      ["ruler", "Scale: 1:1.72. Use the measurements, don’t trace."],
    ]);
  });

  it("gives at most two decimal places, with no trailing zeros", () => {
    expect(scaleNote(0.58, "dimensions")).toMatch(/^Scale: 1:1\.72\. /);
    expect(scaleNote(0.8, "dimensions")).toMatch(/^Scale: 1:1\.25\. /);
    expect(scaleNote(0.4, "dimensions")).toMatch(/^Scale: 1:2\.5\. /);
    expect(scaleNote(0.5, "dimensions")).toMatch(/^Scale: 1:2\. /);
    expect(scaleNote(0.4999, "dimensions")).toMatch(/^Scale: 1:2\. /);
    expect(scaleNote(0.00237, "dimensions")).toMatch(/^Scale: 1:421\.94\. /);
  });

  it("never says 1:1 for a shrunk drawing, however little it's shrunk", () => {
    for (const scale of [0.99, 0.996, 0.9999, 1 - Number.EPSILON]) {
      expect(scaleNote(scale, "dimensions")).toBe(
        "Scale: 1:1.01. Use the measurements, don’t trace.",
      );
    }
  });
});
