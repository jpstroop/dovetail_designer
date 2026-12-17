import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { keyLineAt } from "../../../src/core/drawing/dimensionPlan";
import { textWidth } from "../../../src/core/drawing/dimensionChain";
import { usualReach } from "../../../src/core/drawing/layoutView";
import type { Note } from "../../../src/core/drawing/note";
import type { RulerPlan } from "../../../src/core/drawing/rulerPlan";
import { rulerPlan } from "../../../src/core/drawing/rulerPlan";
import type { Fitted } from "../../../src/core/evaluate";
import type { Point2 } from "../../../src/core/geometry/point";
import { edgesAt } from "../../../src/core/layout/pinLayout";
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
    layout: {
      type: "random",
      samePins: false,
      tails: 5,
      pinWidthMin: inches(0.3),
      pinWidthMax: inches(0.5),
    },
  }),
  makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }),
  makeDesign({ joint: halfTailJoint(), pinThickness: 0.75 }),
  makeDesign({ joint: secretJoint(), pinThickness: 0.75 }),
  makeDesign({ joint: { type: "mitered_half_blind" } }),
];

const DIMENSIONED: ReadonlyArray<Design> = [
  ...DESIGNS,
  makeDesign({ width: 2, layout: { type: "even", tails: 5, pinWidth: inches(0.25) } }),
  makeDesign({
    units: "mm",
    layout: { type: "custom", pinWidths: [8, 6, 10, 6], tailWeights: [1, 3, 2] },
  }),
];

describe("rulerPlan", () => {
  it("lays the ruler from its 0 on the bottom edge to its span on the top edge, nearer the end", () => {
    for (const design of DESIGNS) {
      const [fitted, plan] = planOf(design);
      const { width } = fitted.design;
      const baseline = -fitted.design.pinBoard.thickness;
      const [zero, far] = plan.ruler;
      expect(zero[1]).toBe(0);
      expect(far[1]).toBe(width);
      expect(Math.hypot(far[0] - zero[0], far[1] - zero[1])).toBeCloseTo(plan.readings.span, 9);
      expect(far[0]).toBeGreaterThanOrEqual(zero[0]);
      expect(far[0]).toBeLessThan(baseline);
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
    const [, steep] = planOf(makeDesign({ width: 2, layout: { type: "even", tails: 5 } }));
    expect(steep.ruler[1][0]).toBeGreaterThan(steep.ruler[0][0]);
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

  it("labels each center left of the ruler", () => {
    for (const design of DESIGNS) {
      const [fitted, plan] = planOf(design);
      const { fontSize } = fitted.dimensions;
      const { units } = fitted.design;
      const count = plan.readings.tails.length;
      const centers = plan.labels.slice(2, 2 + count);
      plan.readings.tails.forEach(({ center }, index) => {
        const centerLabel = centers[index];
        expect(centerLabel?.text).toBe(formatLength(center.reading, units));
        expect(centerLabel?.position[1]).toBe(center.at);
        const bottom = center.at - fontSize / 2;
        expect(rightOf(centerLabel, fontSize)).toBeLessThan(rulerUAt(plan.ruler, bottom));
      });
    }
  });

  it("dimensions each tail from its center to its sides past the end of the tail board", () => {
    const placed = { on: 0, beside: 0 };
    for (const design of DIMENSIONED) {
      const [fitted, plan] = planOf(design);
      const { fontSize } = fitted.dimensions;
      const { units } = fitted.design;
      const { layout, frame } = fitted;
      const end = -frame.tailStart;
      expect(plan.dimensions).toHaveLength(2 * layout.tails.length);
      const outside = plan.beside;
      expect(plan.labels).toHaveLength(2 + layout.tails.length);
      const texts = [
        ...plan.dimensions.map(({ label }) => label).filter((label) => label !== ""),
        ...outside.map(({ text }) => text),
      ];
      expect(texts).toHaveLength(plan.dimensions.length);
      placed.on += plan.dimensions.length - outside.length;
      placed.beside += outside.length;
      layout.tails.forEach((tail, index) => {
        const [low, high] = edgesAt(tail, -layout.inset);
        const middle = (low + high) / 2;
        const toSide = plan.readings.tails[index]?.toSide ?? Number.NaN;
        expect(Math.abs(toSide - (middle - low))).toBeLessThanOrEqual(
          CONFIG.ruler.readingStep[units] / 2 + TOLERANCE,
        );
        expect(Math.abs(toSide - (high - middle))).toBeLessThanOrEqual(
          CONFIG.ruler.readingStep[units] / 2 + TOLERANCE,
        );
        const [below, above] = plan.dimensions.slice(2 * index, 2 * index + 2);
        expect(below?.start[1]).toBeCloseTo(low, 9);
        expect(below?.end[1]).toBeCloseTo(middle, 9);
        expect(above?.start[1]).toBeCloseTo(middle, 9);
        expect(above?.end[1]).toBeCloseTo(high, 9);
        expect(texts.filter((text) => text === formatLength(toSide, units)).length).toBeGreaterThan(
          0,
        );
      });
      for (const { start, end: to, offset } of plan.dimensions) {
        expect(start[0]).toBe(end);
        expect(to[0]).toBe(end);
        expect(start[0] + offset).toBeGreaterThan(end + frame.proud);
      }
      for (const note of outside) {
        expect(leftOf(note, fontSize)).toBeGreaterThan(end + frame.proud);
      }
      expect(new Set(texts)).toEqual(
        new Set(plan.readings.tails.map(({ toSide }) => formatLength(toSide, units))),
      );
    }
    expect(placed.on).toBeGreaterThan(0);
    expect(placed.beside).toBeGreaterThan(0);
  });

  it("shows a tail's distance once, at its center, when larger text would run the two together", () => {
    const fitted = fittedOf(makeDesign({ width: 12, layout: { type: "even", tails: 12 } }));
    const { dimensions, readings } = fitted.ruler;
    const halves = readings.tails.map(({ sides }) => (sides[1] - sides[0]) / 2);
    const narrowest = Math.min(...halves);
    const planAt = (fontSize: number): RulerPlan =>
      rulerPlan(fitted.design, fitted, fitted.sections, { ...fitted.dimensions, fontSize });
    expect(fitted.ruler.beside).toHaveLength(2 * halves.length);
    expect(narrowest).toBeGreaterThan(fitted.dimensions.fontSize);
    expect(planAt(narrowest * 0.99).beside).toHaveLength(2 * halves.length);
    const crowded = planAt(narrowest * 1.01);
    expect(crowded.beside.map(({ text }) => text)).toEqual(
      readings.tails.map(({ toSide }) => formatLength(toSide, "in")),
    );
    crowded.beside.forEach(({ position }, index) => {
      expect(position[1]).toBeCloseTo(readings.tails[index]?.center.at ?? Number.NaN, 9);
    });
    expect(crowded.dimensions).toHaveLength(dimensions.length);
  });

  it("keeps the distances on their dimensions where larger text still fits", () => {
    const fitted = fittedOf(makeDesign({ width: 12, layout: { type: "even", tails: 2 } }));
    const fontSize = 1.1 * fitted.dimensions.fontSize;
    const plans = { ...fitted.dimensions, fontSize };
    const plan = rulerPlan(fitted.design, fitted, fitted.sections, plans);
    expect(plan.beside).toEqual([]);
    expect(plan.dimensions.map(({ label }) => label)).toEqual(
      plan.readings.tails.flatMap(({ toSide }) =>
        [toSide, toSide].map((at) => formatLength(at, "in")),
      ),
    );
  });

  it("leaves both distances of a crowded tail as they are in text of the usual size", () => {
    const fitted = fittedOf(makeDesign({ width: 36, layout: { type: "graduated", ratio: 1.1 } }));
    const { beside, dimensions } = fitted.ruler;
    const heights = beside.map(({ position }) => position[1]);
    const gaps = heights.slice(1).map((at, index) => at - (heights[index] ?? Number.NaN));
    expect(Math.min(...gaps)).toBeLessThan(fitted.dimensions.fontSize);
    expect(beside).toHaveLength(dimensions.filter(({ label }) => label === "").length);
  });

  it("reaches the tail board's outline and its title past the ruler and every reading", () => {
    for (const design of DESIGNS) {
      const [fitted, plan] = planOf(design);
      const { fontSize } = fitted.dimensions;
      const outline = plan.view.tails[0] ?? [];
      const left = outline[0]?.[0] ?? Number.NaN;
      expect(left).toBeLessThan(usualReach(fitted.design, fontSize).left);
      for (const label of plan.labels) {
        expect(leftOf(label, fontSize)).toBeGreaterThan(left);
      }
      expect(outline.slice(1, -1)).toEqual(fitted.view.tails[0]?.slice(1, -1));
      expect(outline.at(-1)).toEqual([left, fitted.design.width]);
      expect(plan.view.tails.slice(1).length).toBe(fitted.view.tails.length - 1);
      const [title, ...others] = plan.view.titles;
      expect(others.length).toBe(Math.max(0, fitted.view.titles.length - 1));
      if (title !== undefined) {
        expect(title.text).toBe(fitted.view.titles[0]?.text);
        expect(title.position).toEqual([left, fitted.view.titles[0]?.position[1]]);
      }
    }
  });

  it("keeps every view beside the main one clear right of the dimensions past the end", () => {
    const shown = { pinEnd: 0 };
    for (const design of DIMENSIONED) {
      const [fitted, plan] = planOf(design);
      const { fontSize } = fitted.dimensions;
      const marks = [
        ...plan.dimensions.map(({ start, offset }) => start[0] + offset + fontSize / 2),
        ...plan.beside.map((note) => rightOf(note, fontSize)),
      ];
      const reach = Math.max(...marks);
      const beside = plan.view.pins.flat().map(([u]) => u);
      expect(Math.min(...beside, Number.POSITIVE_INFINITY)).toBeGreaterThan(reach);
      for (const title of plan.view.titles.slice(1)) {
        expect(leftOf(title, fontSize)).toBeGreaterThan(reach);
      }
      if (plan.view.views.includes("pin_end")) {
        shown.pinEnd += 1;
        expect(plan.view.pins[0]?.[0]?.[0]).toBeGreaterThan(fitted.view.pins[0]?.[0]?.[0] ?? 0);
      } else {
        expect(plan.view.pins).toEqual(fitted.view.pins);
      }
    }
    expect(shown.pinEnd).toBeGreaterThan(1);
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
        ...plan.view.tails.flat(),
        ...plan.ruler,
        ...plan.carries.flat(),
        ...plan.dimensions.flatMap(({ start, end }) => [start, end]),
        ...[...plan.labels, ...plan.beside].map(({ position }) => position),
      ];
      expect(points.flat().every(Number.isFinite)).toBe(true);
    }
  });

  it("writes the steps where the notes go, saying how far off a rounded reading can be", () => {
    const [fitted, plan] = planOf(
      makeDesign({ width: 6.2, layout: { type: "graduated", tails: 4, pinWidth: inches(0.25) } }),
    );
    const { key } = fitted.dimensions;
    expect(plan.steps.map(({ text }) => text)).toEqual([
      "Lay a ruler with 0 on the bottom edge and 9 1⁄2″ on the top edge.",
      "Mark each tail’s center at its reading on the ruler.",
      "Square each mark across to the end.",
      "From each center mark, measure out to each side by the distances shown.",
      "Distances to the sides are to the nearest 1⁄32″.",
      "Readings are to the nearest 1⁄16″, so a center is at most 1⁄64″ off.",
    ]);
    plan.steps.forEach(({ position, anchor }, line) => {
      expect(position).toEqual(keyLineAt(key, line));
      expect(anchor).toBe("end");
    });
    const [, metric] = planOf(
      makeDesign({
        units: "mm",
        width: 151 / CONFIG.inch,
        layout: { type: "graduated", tails: 4, pinWidth: inches(0.25) },
      }),
    );
    expect(metric.steps.at(-1)?.text).toMatch(
      /^Readings are to the nearest 1 mm, so a center is at most 0\.\d mm off\.$/,
    );
    expect(metric.steps[0]?.text).toBe(
      "Lay a ruler with 0 on the bottom edge and 260 mm on the top edge.",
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

  it("says the distances to the sides are rounded when one is", () => {
    const [, plan] = planOf(makeDesign());
    expect(plan.readings.tails[0]?.toSide).toBeCloseTo(inches(19 / 32), 9);
    expect(plan.steps.map(({ text }) => text)).toContain(
      "Distances to the sides are to the nearest 1⁄32″.",
    );
    const [, metric] = planOf(makeDesign({ units: "mm" }));
    expect(metric.steps.map(({ text }) => text)).toContain(
      "Distances to the sides are to the nearest 0.5 mm.",
    );
  });

  it("leaves out the distances' rounding when every distance is exact", () => {
    const [, plan] = planOf({
      ...makeDesign({ width: 8, layout: { type: "even", tails: 4, pinWidth: inches(0.5) } }),
      slope: 6,
    });
    plan.readings.tails.forEach(({ sides, toSide }) => {
      expect(toSide).toBeCloseTo((sides[1] - sides[0]) / 2, 9);
    });
    expect(plan.steps.map(({ text }) => text).join("\n")).not.toMatch(/Distances to the sides/);
  });
});
