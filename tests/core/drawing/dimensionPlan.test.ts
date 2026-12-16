import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Dimension } from "../../../src/core/drawing/dimensionPlan";
import { viewPlacement } from "../../../src/core/drawing/viewPlacement";
import type { DimensionPlan } from "../../../src/core/drawing/dimensionPlan";
import type { Note } from "../../../src/core/drawing/note";
import { dimensionPlan } from "../../../src/core/drawing/dimensionPlan";
import { keyLineAt } from "../../../src/core/drawing/dimensionPlan";
import { textWidth } from "../../../src/core/drawing/dimensionPlan";
import { usualFontSize } from "../../../src/core/drawing/dimensionPlan";
import { formatLength } from "../../../src/core/units/length";
import { fittedOf } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { CONFIG } from "../../../src/core/config";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const SLOPE_NOTE = "slope 1:7 (8.1°)";
const ROUNDING_NOTE = "~ marks sizes rounded to the nearest 1⁄64″";
const CHAMFER_NOTE = "proud ends chamfered";

function plan(design: Design): DimensionPlan {
  const settled = settle(design);
  return dimensionPlan(settled, fittedOf(design), usualFontSize(settled.width));
}

function beside(result: DimensionPlan): ReadonlyArray<Note> {
  return result.notes.filter(
    ({ text }) => text !== SLOPE_NOTE && text !== ROUNDING_NOTE && !text.startsWith(CHAMFER_NOTE),
  );
}

function counts(labels: ReadonlyArray<string>): Readonly<Record<string, number>> {
  return labels.reduce<Record<string, number>>(
    (tally, text) => ({ ...tally, [text]: (tally[text] ?? 0) + 1 }),
    {},
  );
}

function texts(result: DimensionPlan): Readonly<Record<string, number>> {
  const shown = result.dimensions.map(({ label }) => label).filter((label) => label !== "");
  return counts([...shown, ...beside(result).map(({ text }) => text)]);
}

function atU(result: DimensionPlan, u: number): ReadonlyArray<Dimension> {
  return result.dimensions.slice(0, -1).filter(({ start }) => Math.abs(start[0] - u) < 1e-6);
}

function cramped(): DimensionPlan {
  return plan(
    makeDesign({
      width: 4.5,
      tailThickness: 0.375,
      pinThickness: 0.875,
      layout: {
        type: "even",
        tails: 4,
        pinWidth: inches(0.25),
        endPins: "custom",
        endPinWidth: inches(0.375),
      },
      joint: { type: "half_blind", lap: inches(0.25) },
    }),
  );
}

describe("dimensionPlan", () => {
  it("dimensions every width once", () => {
    const result = plan(makeDesign());
    expect(result.fontSize).toBeCloseTo((6 * CONFIG.inch) / 50, 12);
    expect(texts(result)).toEqual({
      "1″": 4,
      "1⁄2″": 3,
      "1⁄4″": 2,
      "~1 7⁄32″": 4,
      "~9⁄32″": 3,
      "~9⁄64″": 2,
      "3⁄4″": 1,
      "6″": 1,
    });
    expect(result.notes.slice(-2).map(({ text }) => text)).toEqual([SLOPE_NOTE, ROUNDING_NOTE]);
    const [slope, rounding] = result.notes.slice(-2);
    expect(result.key.at).toEqual(slope?.position);
    expect(result.key.notes).toBe(2);
    expect(result.key.step).toBeCloseTo(
      (slope?.position[1] ?? 0) - (rounding?.position[1] ?? 0),
      9,
    );
  });

  it("dimensions the miters and half tails at the baseline and beside the pin board's end", () => {
    const design = makeDesign({ joint: halfTailJoint(), proud: 0.0625 });
    const shift = viewPlacement(settle(design), 0, usualFontSize(design.width))?.shift ?? 0;
    const result = plan(design);
    const from = (u: number, low: number, high: number): boolean =>
      result.dimensions.some(
        ({ start, end }) =>
          Math.abs(start[0] - u) < 1e-9 &&
          Math.abs(start[1] - low) < 1e-9 &&
          Math.abs(end[1] - high) < 1e-9,
      );
    expect(from(-inches(0.75), 0, inches(0.75))).toBe(true);
    expect(from(shift, 0, inches(0.75))).toBe(true);
    expect(from(-inches(0.75), inches(5.25), inches(6))).toBe(true);
    expect(from(shift, inches(5.25), inches(6))).toBe(true);
  });

  it("puts the chains outside the drawing", () => {
    const result = plan(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const baseline = atU(result, -0.75 * CONFIG.inch);
    expect(baseline).toHaveLength(10);
    for (const item of baseline.filter(({ start, end }) => start[1] !== end[1])) {
      expect(item.offset).toBeLessThan(0);
    }
    const end = atU(result, -0.25 * CONFIG.inch).filter(({ start, end: to }) => start[0] === to[0]);
    expect(end).toHaveLength(9);
    for (const item of end) {
      expect(item.offset).toBeGreaterThan(0.25 * CONFIG.inch);
    }
    const top = result.dimensions.filter(
      ({ start }) => Math.abs(start[1] - 6 * CONFIG.inch) < 1e-6,
    );
    expect(top).toHaveLength(2);
    for (const item of top) {
      expect(item.offset).toBeLessThan(0);
    }
  });

  it("moves cramped labels beside a second column", () => {
    const result = cramped();
    const unlabeled = result.dimensions.filter(({ label }) => label === "");
    const moved = beside(result);
    expect(unlabeled).toHaveLength(moved.length);
    expect(new Set(moved.map(({ anchor }) => anchor))).toEqual(new Set(["start", "end", "middle"]));
    const starting = moved.filter(({ anchor, text }) => anchor === "start" && text === "~5⁄64″");
    expect(starting).toHaveLength(3);
    const overall = result.dimensions.at(-1);
    expect(overall?.label).toBe("4 1⁄2″");
    const furthest = Math.max(...atU(result, -0.25 * CONFIG.inch).map(({ offset }) => offset));
    expect(overall?.offset).toBeGreaterThan(furthest);
  });

  it("measures each inner edge from the top, from its corner", () => {
    const design = makeDesign();
    const { layout } = fittedOf(design);
    const result = plan(design);
    const left = result.ordinates.filter(({ note }) => note.anchor === "end");
    const right = result.ordinates.filter(({ note }) => note.anchor === "start");
    const edges = layout.pins
      .flatMap((pin) => [pin.low, pin.high])
      .sort((a, b) => a - b)
      .slice(1);
    expect(edges.at(-1)).toBeCloseTo(6 * CONFIG.inch, 12);
    expect(left.map(({ leader }) => leader[0])).toEqual(
      edges.map((edge) => [-0.75 * CONFIG.inch, edge]),
    );
    expect(left.map(({ note }) => note.text)).toEqual(
      edges.map((edge) => formatLength(6 * CONFIG.inch - edge, "in")),
    );
    expect(left.at(-1)?.note.text).toBe("0″");
    expect(left.at(-1)?.note.position[1]).toBeCloseTo(6 * CONFIG.inch + result.fontSize * 0.7, 12);
    expect(right).toHaveLength(edges.length);
    for (const { leader, note } of left) {
      expect(leader[1]?.[1]).toBe(leader[0]?.[1]);
      expect(note.position[0]).toBeLessThan(leader[1]?.[0] ?? 0);
    }
    for (const { leader, note } of right) {
      expect(leader[0]?.[0]).toBeCloseTo(0, 12);
      expect(leader[1]?.[0]).toBeGreaterThan(0);
      expect(note.position[0]).toBeGreaterThan(leader.at(-1)?.[0] ?? 0);
    }
  });

  it("leads down each column of running distances with arrows from one to the next", () => {
    for (const result of [plan(makeDesign()), cramped()]) {
      expect(result.runs).toHaveLength(2);
      const columns = [
        result.ordinates.filter(({ note }) => note.anchor === "end"),
        result.ordinates.filter(({ note }) => note.anchor === "start"),
      ];
      result.runs.forEach(({ line, arrows }, index) => {
        const column = columns[index] ?? [];
        const heights = column.map(({ note }) => note.position[1]).reverse();
        expect(line.map(([, v]) => v)).toEqual([heights[0], heights.at(-1)]);
        expect(arrows.map(([, v]) => v)).toEqual(heights.slice(1));
        const [u] = line[0];
        expect(line[1][0]).toBe(u);
        for (const [at] of arrows) {
          expect(at).toBe(u);
        }
        for (const { leader } of column) {
          expect(u).toBeCloseTo(((leader[2]?.[0] ?? 0) + (leader[3]?.[0] ?? 0)) / 2, 12);
        }
      });
    }
  });

  it("starts the running distances at the end inside a lap and beyond proud tails", () => {
    const lapped = plan(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    for (const { leader } of lapped.ordinates.filter(({ note }) => note.anchor === "start")) {
      expect(leader[0]?.[0]).toBeCloseTo(-0.25 * CONFIG.inch, 12);
      expect(leader[1]?.[0]).toBeGreaterThan(0);
    }
    const proud = plan(makeDesign({ proud: 0.125 }));
    for (const { leader } of proud.ordinates.filter(({ note }) => note.anchor === "start")) {
      expect(leader[0]?.[0]).toBeCloseTo(0, 12);
      expect(leader[1]?.[0]).toBeGreaterThan(0.125 * CONFIG.inch);
    }
  });

  it("puts the overall width just beyond the end chain and its labels", () => {
    const result = plan(makeDesign());
    const { fontSize } = result;
    const reach = Math.max(
      ...beside(result)
        .filter(({ anchor }) => anchor === "start")
        .map(({ position, text }) => position[0] + fontSize * text.length * 0.62),
    );
    expect(result.dimensions.at(-1)?.offset).toBeCloseTo(reach + fontSize * 2.2, 12);
    const roomy = plan(
      makeDesign({
        layout: { type: "even", tails: 1, pinWidth: inches(2), endPins: "full" },
      }),
    );
    const chain = Math.max(...atU(roomy, 0).map(({ offset }) => offset));
    expect(roomy.dimensions.at(-1)?.offset).toBeCloseTo(chain + roomy.fontSize * 2.2, 12);
  });

  it("spreads crowded running distances apart with bent leaders", () => {
    const result = cramped();
    const right = result.ordinates.filter(({ note }) => note.anchor === "start");
    const heights = right.map(({ note }) => note.position[1]);
    const gaps = heights.slice(1).map((height, index) => height - (heights[index] ?? 0));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(result.fontSize * 1.3 - 1e-6);
    const bent = right.filter(
      ({ leader }) => Math.abs((leader[0]?.[1] ?? 0) - (leader.at(-1)?.[1] ?? 0)) > 1e-9,
    );
    expect(bent.length).toBeGreaterThan(0);
    for (const { leader, note } of right) {
      expect(leader.at(-1)?.[1]).toBe(note.position[1]);
    }
  });

  it("dimensions a mitered half-blind joint's pins beside the pin board's end", () => {
    const design = makeDesign({ joint: { type: "mitered_half_blind" } });
    const placement = viewPlacement(settle(design), 0, usualFontSize(design.width));
    if (placement === undefined) {
      throw new Error("No views beside the face.");
    }
    const { shift } = placement;
    const result = plan(design);
    const top = result.dimensions.filter(
      ({ start }) => Math.abs(start[1] - 6 * CONFIG.inch) < 1e-6,
    );
    expect(top.map(({ start, end }) => [start[0], end[0]])).toEqual([
      [expect.closeTo(-0.75 * CONFIG.inch, 9), -0],
    ]);
    const ends = atU(result, shift).filter(({ start, end }) => start[1] !== end[1]);
    expect(ends.length).toBeGreaterThan(0);
    expect(atU(result, 0).filter(({ start, end }) => start[0] === end[0])).toEqual([]);
    const overall = result.dimensions.at(-1);
    expect(overall?.start[0]).toBeCloseTo(shift, 9);
    expect(result.ordinates.some(({ leader }) => leader[0]?.[0] === shift)).toBe(true);
    expect(result.notes.some(({ text }) => text.startsWith(CHAMFER_NOTE))).toBe(false);
  });

  it("gives a secret mitered joint its tail length and lap along the top, and notes the laps", () => {
    const design = makeDesign({ joint: secretJoint(), layout: { type: "even" } });
    const result = plan(design);
    const top = result.dimensions.filter(
      ({ start }) => Math.abs(start[1] - 6 * CONFIG.inch) < 1e-6,
    );
    expect(top.map(({ start, end }) => (end[0] - start[0]) / CONFIG.inch)).toEqual([
      expect.closeTo(0.5625, 9),
      expect.closeTo(0.1875, 9),
    ]);
    expect(result.notes.map(({ text }) => text)).toContain(
      "both boards lapped 3⁄16″ and mitered 45°",
    );
  });

  it("dimensions each of a secret mitered joint's miters at the baseline and at the end", () => {
    const design = makeDesign({ joint: secretJoint(), layout: { type: "even" } });
    const result = plan(design);
    const { layout } = fittedOf(design);
    const across = (u: number): ReadonlyArray<Dimension> =>
      atU(result, u).filter(({ start, end }) => start[0] === end[0]);
    const atBaseline = across(-0.75 * CONFIG.inch);
    const atEnd = across(-0.1875 * CONFIG.inch);
    expect(atBaseline).toHaveLength(9);
    expect(atEnd).toHaveLength(9);
    const span = (dimension: Dimension | undefined): number =>
      (dimension?.end[1] ?? 0) - (dimension?.start[1] ?? 0);
    expect(span(atBaseline[0])).toBeCloseTo(0.5625 * CONFIG.inch, 9);
    expect(span(atEnd[0])).toBeCloseTo(0.5625 * CONFIG.inch + layout.inset, 9);
  });

  it("adds a dimension for proud tails along the top", () => {
    const result = plan(makeDesign({ proud: 0.03125 }));
    const top = result.dimensions.filter(
      ({ start }) => Math.abs(start[1] - 6 * CONFIG.inch) < 1e-6,
    );
    expect(top).toHaveLength(2);
    expect(beside(result).map(({ text }) => text)).toContain("1⁄32″");
  });

  it("skips the rounding note in millimeters", () => {
    const result = plan(makeDesign({ units: "mm" }));
    expect(result.notes.at(-1)?.text).toBe(SLOPE_NOTE);
    expect(result.notes.map(({ text }) => text)).not.toContain(ROUNDING_NOTE);
    expect(result.dimensions.at(-1)?.label).toBe("152.4 mm");
  });

  it("notes the chamfer on proud ends", () => {
    expect(plan(makeDesign({ proud: 0.125 })).notes.map(({ text }) => text)).toContain(
      `${CHAMFER_NOTE} 1⁄16″`,
    );
    const plain = plan(makeDesign({ proud: 0.125, chamfer: 0 })).notes;
    expect(plain.some(({ text }) => text.startsWith(CHAMFER_NOTE))).toBe(false);
  });
});

describe("keyLineAt", () => {
  it("puts each line of the notes and key a step below the one before", () => {
    const key = { at: [-3, -4] as const, notes: 2, step: 1.5 };
    expect(keyLineAt(key, 0)).toEqual([-3, -4]);
    expect(keyLineAt(key, 2)).toEqual([-3, -7]);
  });

  it("places the notes on its lines", () => {
    const result = plan(makeDesign());
    expect(result.notes.at(-1)?.position).toEqual(keyLineAt(result.key, result.key.notes - 1));
  });
});

describe("textWidth", () => {
  it("allows each character a share of the font size", () => {
    expect(textWidth("1⁄2″", 10)).toBeCloseTo(4 * 10 * CONFIG.dimensions.glyphWidth, 9);
    expect(textWidth("", 10)).toBe(0);
  });
});
