import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { FigureParts } from "../../../src/core/drawing/figureParts";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { Marking } from "../../../src/core/drawing/marks";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

const fitted = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));

function partsOf(marking: Marking): FigureParts {
  return layoutFigure(fitted, marking).parts;
}

describe("figureParts", () => {
  it("takes the dimensions into the marked joint, and nothing with no marking", () => {
    const bare = partsOf("none");
    expect(bare.marked).toEqual(bare.joint);
    expect(bare.joint.top).toBe(-152.4);
    expect(bare.joint.right).toBeCloseTo(0, 9);
    expect(bare.joint.bottom).toBeCloseTo(0, 9);
    for (const marking of ["dimensions", "distances", "ruler"] as const) {
      const { joint, marked } = partsOf(marking);
      expect(joint).toEqual(bare.joint);
      expect(marked.right).toBeGreaterThan(joint.right);
    }
    expect(partsOf("ruler").marked.left).toBe(bare.joint.left);
  });

  it("lists the tails down the drawing, top first", () => {
    const { tails, joint } = partsOf("none");
    expect(tails).toHaveLength(4);
    const edges = [joint.top, ...tails.flat(), joint.bottom];
    expect(edges).toEqual([...edges].sort((a, b) => a - b));
  });

  it("runs the notes from the first line under the board to the last of the key", () => {
    for (const marking of ["none", "dimensions", "distances", "ruler"] as const) {
      const { notes, labels, views } = partsOf(marking);
      const under = labels.filter(({ top, right }) => top > 0 && right < (views[0]?.left ?? 0));
      expect(notes[1]).toBeCloseTo(Math.max(...under.map(({ bottom }) => bottom)), 3);
      const lines = under.filter(({ left, right }) => right - left > inches(1));
      expect(notes[0]).toBeLessThanOrEqual(Math.min(...lines.map(({ top }) => top)) + 1e-3);
    }
  });

  it("bounds every view beside the main one and every label", () => {
    const { views, labels, joint } = partsOf("dimensions");
    expect(views).toHaveLength(2);
    expect(views.every(({ left }) => left > joint.right)).toBe(true);
    const figure = layoutFigure(fitted, "dimensions");
    expect(labels).toHaveLength(
      figure.marks.labels.length + figure.titles.length + figure.lapLabels.length,
    );
  });
});
