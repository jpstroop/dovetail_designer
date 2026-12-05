import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { layoutFigure } from "../../../src/ui/drawing/layoutFigure";
import { makeDesign } from "../../makeDesign";
import { fittedOf } from "../fitted";

const fitted = fittedOf(makeDesign({ proud: 1 / 16 }));
const all = layoutFigure(fitted.view, fitted.dimensions, "dimensions");
const distances = layoutFigure(fitted.view, fitted.dimensions, "distances");

describe("layoutFigure", () => {
  it("draws every face as a closed path, y down", () => {
    expect(all.tails).toHaveLength(fitted.view.tails.length);
    expect(all.pins).toHaveLength(fitted.view.pins.length);
    expect(all.tails[0]).toMatch(/^M -?[\d.]+,-?[\d.]+ L .* Z$/);
    expect(all.tailColor).toBe(fitted.view.tailColor);
    expect(all.pinColor).toBe(fitted.view.pinColor);
    expect(all.hidden).toBe(false);
  });

  it("draws each dimension with extension lines, two arrows and its label", () => {
    const { dimensions, notes } = fitted.dimensions;
    const marks = all.marks;
    expect(all.marking).toBe("dimensions");
    expect(marks.arrows).toHaveLength(2 * dimensions.length);
    expect(marks.lines).toHaveLength(4 * dimensions.length);
    const labeled = dimensions.filter((dimension) => dimension.label !== "").length;
    expect(marks.labels).toHaveLength(labeled + notes.length);
  });

  it("reads vertical labels from top to bottom", () => {
    const angles = new Set(all.marks.labels.map((label) => label.angle));
    expect(angles).toEqual(new Set([0, 90]));
  });

  it("draws the running distances as extension lines with labels, without the dimensions", () => {
    const { ordinates, runs } = fitted.dimensions;
    expect(distances.marking).toBe("distances");
    expect(distances.marks.lines).toHaveLength(ordinates.length + runs.length);
    expect(distances.marks.arrows).toHaveLength(ordinates.length - runs.length);
    expect(distances.marks.arrows[0]).toMatch(/^M (-?[\d.]+,-?[\d.]+ L ){2}-?[\d.]+,-?[\d.]+ Z$/);
    expect(distances.marks.labels.map((label) => label.text)).toEqual(
      ordinates.map((ordinate) => ordinate.note.text),
    );
    expect(distances.marks.lines[0]).toMatch(/^M (-?[\d.]+,-?[\d.]+ L ){3}-?[\d.]+,-?[\d.]+$/);
  });

  it("draws no marks for none, and fits its box to what is shown", () => {
    const bare = layoutFigure(fitted.view, fitted.dimensions, "none");
    expect(bare.marks).toEqual({ lines: [], arrows: [], labels: [] });
    expect(bare.box.width).toBeLessThan(distances.box.width);
    expect(distances.box.width).toBeLessThan(all.box.width);
    expect(bare.box.height).toBeLessThan(all.box.height);
    const width = fitted.design.width;
    expect(bare.box.height).toBeCloseTo(width + 10, 3);
    expect(bare.box.y).toBeCloseTo(-width - 5, 3);
  });
});
