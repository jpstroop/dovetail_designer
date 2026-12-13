import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { textWidth } from "../../../src/core/drawing/dimensionPlan";
import { emptyReach } from "../../../src/ui/drawing/figureBounds";
import { EMPTY_MARKS } from "../../../src/ui/drawing/marks";
import { labelCorners } from "../../../src/ui/drawing/marks";
import { marksOf } from "../../../src/ui/drawing/marks";
import { noteLabel } from "../../../src/ui/drawing/marks";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

const fitted = fittedOf(makeDesign());
const plan = fitted.dimensions;

describe("noteLabel", () => {
  it("sets a note level, y down", () => {
    expect(noteLabel({ position: [2, 3], text: "Slope", anchor: "end" })).toEqual({
      x: 2,
      y: -3,
      text: "Slope",
      anchor: "end",
      angle: 0,
      onWood: false,
    });
  });
});

describe("labelCorners", () => {
  it("bounds the text from its anchor, turned with the label", () => {
    const width = textWidth("Tail", 2);
    const level = labelCorners(
      { x: 0, y: 0, text: "Tail", anchor: "start", angle: 0, onWood: false },
      2,
    );
    expect(level).toEqual([
      [0, -1],
      [width, -1],
      [width, 1],
      [0, 1],
    ]);
    const turned = labelCorners(
      { x: 0, y: 0, text: "Tail", anchor: "end", angle: 90, onWood: false },
      2,
    );
    expect(turned[0]?.[0]).toBeCloseTo(1, 9);
    expect(turned[0]?.[1]).toBeCloseTo(-width, 9);
    const middle = labelCorners(
      { x: 0, y: 0, text: "Tail", anchor: "middle", angle: 0, onWood: false },
      2,
    );
    expect(middle[0]?.[0]).toBeCloseTo(-width / 2, 9);
  });
});

describe("marksOf", () => {
  it("marks nothing for none, and leaves the reach empty", () => {
    const reach = emptyReach();
    expect(marksOf(fitted, "none", reach)).toBe(EMPTY_MARKS);
    expect(reach).toEqual(emptyReach());
  });

  it("draws two arrows a dimension and a leader a running distance, widening the reach", () => {
    const reach = emptyReach();
    const dimensions = marksOf(fitted, "dimensions", reach);
    expect(dimensions.arrows).toHaveLength(2 * plan.dimensions.length);
    expect(reach.right).toBeGreaterThan(reach.left);
    const distances = marksOf(fitted, "distances", emptyReach());
    expect(distances.labels).toHaveLength(plan.ordinates.length);
    expect(distances.lines).toHaveLength(plan.ordinates.length + plan.runs.length);
  });

  it("draws the ruler, a line to each tail and its dimensions, with its readings and steps", () => {
    const reach = emptyReach();
    const ruler = marksOf(fitted, "ruler", reach);
    const { carries, dimensions, labels, steps } = fitted.ruler;
    expect(ruler.lines).toHaveLength(1 + carries.length + 4 * dimensions.length);
    expect(ruler.lines[0]).toMatch(/^M -?[\d.]+,-?[\d.]+ L -?[\d.]+,-?[\d.]+$/);
    expect(ruler.arrows).toHaveLength(2 * dimensions.length);
    expect(ruler.labels.map(({ text }) => text)).toEqual([
      ...[...labels, ...steps].map(({ text }) => text),
      ...dimensions.map(({ label }) => label).filter((label) => label !== ""),
    ]);
    expect(ruler.labels.map(({ onWood }) => onWood)).toEqual(
      ruler.labels.map((_, index) => index < labels.length),
    );
    expect(marksOf(fitted, "dimensions", emptyReach()).labels.some(({ onWood }) => onWood)).toBe(
      false,
    );
    expect(reach.left).toBeCloseTo(fitted.ruler.ruler[0][0], 3);
    expect(reach.right).toBeGreaterThan(-fitted.frame.tailStart);
  });
});
