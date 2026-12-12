import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { keyLineAt } from "../../../src/core/drawing/dimensionPlan";
import { textWidth } from "../../../src/core/drawing/dimensionPlan";
import { outlineLeft } from "../../../src/core/drawing/layoutView";
import type { Note } from "../../../src/core/drawing/note";
import type { RulerPlan } from "../../../src/core/drawing/rulerPlan";
import { rulerPlan } from "../../../src/core/drawing/rulerPlan";
import type { Fitted } from "../../../src/core/evaluate";
import type { Point2 } from "../../../src/core/geometry/point";
import { formatLength } from "../../../src/core/units/length";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const TOLERANCE = 1e-9;

function planOf(design: Design): readonly [Fitted, RulerPlan] {
  const fitted = fittedOf(design);
  return [fitted, rulerPlan(fitted.design, fitted, fitted.sections, fitted.dimensions)];
}

function leftOf(note: Note | undefined, fontSize: number): number {
  if (note === undefined) {
    return Number.NaN;
  }
  const width = textWidth(note.text, fontSize);
  const { anchor } = note;
  return note.position[0] - (anchor === "end" ? width : anchor === "middle" ? width / 2 : 0);
}

function rightOf(note: Note | undefined, fontSize: number): number {
  if (note === undefined) {
    return Number.NaN;
  }
  const width = textWidth(note.text, fontSize);
  const { anchor } = note;
  return note.position[0] + (anchor === "start" ? width : anchor === "middle" ? width / 2 : 0);
}

function rulerUAt([[u0, v0], [u1, v1]]: readonly [Point2, Point2], v: number): number {
  return u0 + ((u1 - u0) * (v - v0)) / (v1 - v0);
}

const DESIGNS: ReadonlyArray<Design> = [
  makeDesign(),
  makeDesign({ width: 6.2, layout: { type: "graduated", tails: 4, pinWidth: inches(0.25) } }),
  makeDesign({
    units: "mm",
    layout: { type: "random", tails: 5, pinWidthMin: inches(0.3), pinWidthMax: inches(0.5) },
  }),
  makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }),
  makeDesign({ joint: halfTailJoint(), pinThickness: 0.75 }),
  makeDesign({ joint: secretJoint(), pinThickness: 0.75 }),
];

describe("rulerPlan", () => {
  it("lays the ruler from its 0 on the bottom edge to its span on the top edge", () => {
    for (const design of DESIGNS) {
      const [fitted, plan] = planOf(design);
      const { width } = fitted.design;
      const [zero, far] = plan.ruler;
      expect(zero[1]).toBe(0);
      expect(far[1]).toBe(width);
      expect(Math.hypot(far[0] - zero[0], far[1] - zero[1])).toBeCloseTo(plan.readings.span, 9);
      expect(far[0]).toBeLessThanOrEqual(zero[0]);
      const ends = plan.labels.slice(0, 2);
      expect(ends.map(({ text }) => text)).toEqual([
        formatLength(0, fitted.design.units),
        formatLength(plan.readings.span, fitted.design.units),
      ]);
      expect(ends[0]?.position[0]).toBe(zero[0]);
      expect(ends[0]?.position[1]).toBeLessThan(0);
      expect(ends[1]?.position[0]).toBe(far[0]);
      expect(ends[1]?.position[1]).toBeGreaterThan(width);
    }
  });

  it("runs a line square from the ruler through each tail's center to the end", () => {
    for (const design of DESIGNS) {
      const [fitted, plan] = planOf(design);
      expect(plan.carries).toHaveLength(fitted.layout.tails.length);
      plan.carries.forEach(([from, to], index) => {
        const center = plan.readings.tails[index]?.center.at ?? Number.NaN;
        expect(from[1]).toBe(center);
        expect(to).toEqual([-fitted.frame.tailStart, center]);
        expect(from[0]).toBeCloseTo(rulerUAt(plan.ruler, center), 9);
        const reading = plan.readings.tails[index]?.center.reading ?? Number.NaN;
        const along = Math.hypot(from[0] - plan.ruler[0][0], from[1]);
        expect(Math.abs(along - reading)).toBeLessThanOrEqual(
          (plan.readings.offBy * plan.readings.span) / fitted.design.width + TOLERANCE,
        );
      });
    }
  });

  it("labels each center left of the ruler and each side between the ruler and the baseline", () => {
    for (const design of DESIGNS) {
      const [fitted, plan] = planOf(design);
      const { fontSize } = fitted.dimensions;
      const { units } = fitted.design;
      const baseline = -fitted.design.pinBoard.thickness;
      const count = plan.readings.tails.length;
      const centers = plan.labels.slice(2, 2 + count);
      const sides = plan.labels.slice(2 + count);
      expect(sides).toHaveLength(2 * count);
      plan.readings.tails.forEach(({ low, center, high }, index) => {
        const centerLabel = centers[index];
        expect(centerLabel?.text).toBe(formatLength(center.reading, units));
        expect(centerLabel?.position[1]).toBe(center.at);
        const top = center.at + fontSize / 2;
        expect(rightOf(centerLabel, fontSize)).toBeLessThan(rulerUAt(plan.ruler, top));
        const [above, below] = [sides[2 * index], sides[2 * index + 1]];
        expect(above?.text).toBe(formatLength(high.reading, units));
        expect(below?.text).toBe(formatLength(low.reading, units));
        expect(above?.position[1]).toBeGreaterThan(center.at + fontSize / 2);
        expect(below?.position[1]).toBeLessThan(center.at - fontSize / 2);
        for (const side of [above, below]) {
          expect(rightOf(side, fontSize)).toBeLessThan(baseline);
          const bottom = Math.max(0, (side?.position[1] ?? 0) - fontSize / 2);
          expect(leftOf(side, fontSize)).toBeGreaterThan(rulerUAt(plan.ruler, bottom));
        }
      });
    }
  });

  it("reaches the tail board's outline past the ruler and every reading", () => {
    for (const design of DESIGNS) {
      const [fitted, plan] = planOf(design);
      const { fontSize } = fitted.dimensions;
      const left = plan.outline[0]?.[0] ?? Number.NaN;
      expect(plan.left).toBe(left);
      expect(left).toBeLessThanOrEqual(outlineLeft(fitted.design));
      for (const label of plan.labels) {
        expect(leftOf(label, fontSize)).toBeGreaterThan(left);
      }
      expect(plan.outline.slice(1, -1)).toEqual(fitted.view.tails[0]?.slice(1, -1));
      expect(plan.outline.at(-1)).toEqual([left, fitted.design.width]);
    }
  });

  it("places every point and reading at a finite place, though the span rounds to the width", () => {
    for (const design of [
      ...DESIGNS,
      makeDesign({ width: 9, layout: { type: "even", tails: 3 } }),
      makeDesign({ width: 15, layout: { type: "even", tails: 3 } }),
      makeDesign({ width: 18, layout: { type: "even", tails: 6 } }),
    ]) {
      const [, plan] = planOf(design);
      const points = [
        ...plan.outline,
        ...plan.ruler,
        ...plan.carries.flat(),
        ...plan.labels.map(({ position }) => position),
      ];
      expect(points.flat().every(Number.isFinite)).toBe(true);
    }
  });

  it("keeps the default outline when it already reaches past the ruler", () => {
    const [fitted, plan] = planOf(makeDesign({ width: 1, layout: { type: "even", tails: 1 } }));
    expect(plan.readings.span).toBeCloseTo(inches(1), 9);
    expect(plan.outline).toEqual(fitted.view.tails[0]);
  });

  it("writes the steps where the notes go, saying how far off a rounded reading can be", () => {
    const [fitted, plan] = planOf(makeDesign());
    const { key } = fitted.dimensions;
    expect(plan.steps.map(({ text }) => text)).toEqual([
      "Lay a ruler with 0 on the bottom edge and 8″ on the top edge.",
      "Mark each tail’s center at its reading on the ruler.",
      "Mark its sides at the readings beside the tail.",
      "Square each mark across to the end.",
      "Readings are to the nearest 1⁄32″, so a mark is at most 1⁄64″ off.",
    ]);
    plan.steps.forEach(({ position, anchor }, line) => {
      expect(position).toEqual(keyLineAt(key, line));
      expect(anchor).toBe("end");
    });
    const [, metric] = planOf(makeDesign({ units: "mm", width: 151 / CONFIG.inch }));
    expect(metric.steps.at(-1)?.text).toMatch(
      /^Readings are to the nearest 0\.5 mm, so a mark is at most 0\.\d mm off\.$/,
    );
    expect(metric.steps[0]?.text).toBe(
      "Lay a ruler with 0 on the bottom edge and 160 mm on the top edge.",
    );
  });

  it("leaves out the rounding when every reading is exact", () => {
    const [, plan] = planOf({
      ...makeDesign({ width: 8, layout: { type: "even", tails: 4, pinWidth: inches(0.5) } }),
      slope: 6,
    });
    expect(plan.readings.offBy).toBe(0);
    expect(plan.steps).toHaveLength(4);
  });
});
