import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { textWidth } from "../../../src/core/drawing/dimensionPlan";
import { emptyReach } from "../../../src/core/drawing/figureBounds";
import { EMPTY_MARKS } from "../../../src/core/drawing/marks";
import { labelCorners } from "../../../src/core/drawing/marks";
import { MARKING_LABELS } from "../../../src/core/drawing/marks";
import { MARKINGS } from "../../../src/core/drawing/marks";
import { marksOf } from "../../../src/core/drawing/marks";
import { noteLabel } from "../../../src/core/drawing/marks";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

const fitted = fittedOf(makeDesign());
const plan = fitted.dimensions;

describe("MARKINGS", () => {
  it("lists every marking in the order the app offers them, each with its name", () => {
    expect(MARKINGS.map((marking) => MARKING_LABELS[marking])).toEqual([
      "None",
      "Dimensions",
      "Distances from the top edge",
      "Diagonal ruler",
    ]);
    expect(MARKINGS).toEqual(["none", "dimensions", "distances", "ruler"]);
  });
});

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
    expect(marksOf(fitted, "none", reach, reach)).toBe(EMPTY_MARKS);
    expect(reach).toEqual(emptyReach());
  });

  it("draws two arrows a dimension and a leader a running distance, widening the reach", () => {
    const reach = emptyReach();
    const dimensions = marksOf(fitted, "dimensions", emptyReach(), reach);
    expect(dimensions.arrows).toHaveLength(2 * plan.dimensions.length);
    expect(reach.right).toBeGreaterThan(reach.left);
    const distances = marksOf(fitted, "distances", emptyReach(), emptyReach());
    expect(distances.labels).toHaveLength(plan.ordinates.length);
    expect(distances.lines).toHaveLength(plan.ordinates.length + plan.runs.length);
  });

  it("draws the ruler, a line to each tail and its dimensions, with its readings and steps", () => {
    const reach = emptyReach();
    const joint = emptyReach();
    const ruler = marksOf(fitted, "ruler", reach, joint);
    const { carries, dimensions, labels, beside, steps } = fitted.ruler;
    expect(ruler.lines).toHaveLength(1 + carries.length + 4 * dimensions.length);
    expect(ruler.lines[0]).toMatch(/^M -?[\d.]+,-?[\d.]+ L -?[\d.]+,-?[\d.]+$/);
    expect(ruler.arrows).toHaveLength(2 * dimensions.length);
    expect(ruler.labels.map(({ text }) => text)).toEqual([
      ...[...labels, ...beside, ...steps].map(({ text }) => text),
      ...dimensions.map(({ label }) => label).filter((label) => label !== ""),
    ]);
    expect(reach.left).toBeCloseTo(fitted.ruler.ruler[0][0], 3);
    expect(reach.right).toBeCloseTo(-fitted.frame.tailStart, 3);
    expect(joint.left).toBeGreaterThanOrEqual(-fitted.frame.tailStart);
    expect(joint.right).toBeGreaterThan(reach.right);
  });

  it("takes the joint's own labels into its reach, but not the notes or steps under the board", () => {
    const crowded = fittedOf(
      makeDesign({ width: 2, layout: { type: "even", tails: 5, pinWidth: inches(0.25) } }),
    );
    const { fontSize, notes, key } = crowded.dimensions;
    const beside = notes.slice(0, notes.length - key.notes).map(noteLabel);
    expect(beside.length).toBeGreaterThan(0);
    for (const marking of ["dimensions", "distances", "ruler"] as const) {
      const joint = emptyReach();
      const { labels } = marksOf(crowded, marking, emptyReach(), joint);
      const farthest = Math.max(
        ...labels.flatMap((label) => labelCorners(label, fontSize).map(([x]) => x)),
      );
      expect(joint.right).toBeCloseTo(farthest, 3);
      expect(joint.bottom).toBeLessThan(-key.at[1] + fontSize / 2);
    }
  });

  it("marks only the ruler's readings on the board as on the wood", () => {
    const crowded = fittedOf(
      makeDesign({ width: 2, layout: { type: "even", tails: 5, pinWidth: inches(0.25) } }),
    );
    for (const joint of [fitted, crowded]) {
      const { frame } = joint;
      const boardEnd = -frame.tailStart + frame.proud;
      const ruler = marksOf(joint, "ruler", emptyReach(), emptyReach());
      const readings = ruler.labels.filter((label) => label.onWood);
      expect(readings.map(({ text }) => text)).toEqual(joint.ruler.labels.map(({ text }) => text));
      expect(readings.every(({ x }) => x < boardEnd)).toBe(true);
      expect(ruler.labels.filter(({ x }) => x > boardEnd).every(({ onWood }) => !onWood)).toBe(
        true,
      );
    }
    expect(crowded.ruler.beside.length).toBeGreaterThan(0);
    const pastEnd = -crowded.frame.tailStart + crowded.frame.proud;
    const offBoard = marksOf(crowded, "ruler", emptyReach(), emptyReach()).labels.filter(
      ({ x }) => x > pastEnd,
    );
    expect(offBoard.length).toBeGreaterThanOrEqual(crowded.ruler.beside.length);
    expect(
      marksOf(fitted, "dimensions", emptyReach(), emptyReach()).labels.some(({ onWood }) => onWood),
    ).toBe(false);
  });
});
