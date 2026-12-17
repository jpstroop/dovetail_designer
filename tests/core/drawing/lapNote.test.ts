import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { drawingPlans } from "../../../src/core/drawing/drawingPlans";
import { lapNote } from "../../../src/core/drawing/lapNote";
import { pinEndLines } from "../../../src/core/drawing/lapNote";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import { labelCorners } from "../../../src/core/drawing/marks";
import { MARKINGS } from "../../../src/core/drawing/marks";
import type { Span } from "../../../src/core/geometry/point";
import { rectangle } from "../../../src/core/geometry/point";
import type { Joint } from "../../../src/core/joint/joint";
import type { Section } from "../../../src/core/joint/jointSections";
import type { Layout } from "../../../src/core/layout/layout";
import { printFigure } from "../../../src/core/print/printFigure";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const FONT = 10;

const LAP = rectangle([0, 4], [0, 200]);

function ends(...spans: ReadonlyArray<Span>): ReadonlyArray<Section> {
  return spans.map(([low, high]) => [
    [20, low],
    [20, high],
    [4, high],
    [4, low],
  ]);
}

function heightOf(tails: ReadonlyArray<Section>, lines: ReadonlyArray<number>): number {
  return lapNote(LAP, tails, lines, FONT).position[1];
}

const LAYOUTS: ReadonlyArray<Layout> = [
  { type: "even" },
  { type: "even", tails: 1 },
  { type: "even", tails: 6 },
  { type: "graduated" },
  { type: "graduated", tails: 4 },
  { type: "random" },
  { type: "custom", pinWidths: [0.25, 0.5, 0.375, 0.25].map(inches), tailWeights: [1, 2, 1.5] },
];

const HALF_BLIND: Joint = { type: "half_blind", lap: inches(0.1875) };

const DESIGNS: ReadonlyArray<Design> = [4, 6, 12].flatMap((width) => [
  ...LAYOUTS.map((layout) => makeDesign({ joint: HALF_BLIND, layout, width })),
  ...[2, 4].map((tails) =>
    makeDesign({ joint: secretJoint(), layout: { type: "even", tails }, width }),
  ),
]);

function linesAcrossLabel({ lapLabels, marks, fontSize }: LayoutFigure): ReadonlyArray<string> {
  const corners = lapLabels.flatMap((label) => labelCorners(label, fontSize));
  const left = Math.min(...corners.map(([x]) => x));
  const right = Math.max(...corners.map(([x]) => x));
  const top = Math.min(...corners.map(([, y]) => y));
  const bottom = Math.max(...corners.map(([, y]) => y));
  return marks.lines.filter((line) => {
    const points = [...line.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)];
    const xs = points.map((point) => Number(point[1]));
    const ys = points.map((point) => Number(point[2]));
    return (
      Math.max(...xs) > left &&
      Math.min(...xs) < right &&
      Math.max(...ys) > top &&
      Math.min(...ys) < bottom
    );
  });
}

describe("pinEndLines", () => {
  it("gives both sides of each pin's end, up the width", () => {
    expect(pinEndLines(ends([0, 5], [30, 40]))).toEqual([0, 5, 30, 40]);
  });
});

describe("lapNote", () => {
  it("names the lap halfway across it, across from the tail nearest the middle", () => {
    expect(lapNote(LAP, ends([80, 140]), [80, 140], FONT)).toEqual({
      position: [-2, 110],
      text: "Lap",
      anchor: "middle",
    });
    const tails = ends([10, 60], [70, 120], [130, 190]);
    expect(heightOf(tails, [10, 60, 70, 120, 130, 190])).toBe(95);
  });

  it("sits beside a tail's center when a line runs from it", () => {
    expect(heightOf(ends([60, 160]), [60, 110, 160])).toBe(85);
    expect(heightOf(ends([5, 75], [85, 195]), [5, 40, 75, 85, 140, 195])).toBe(112.5);
  });

  it("passes over a tail too narrow for the text, and stays off the pins while a tail fits", () => {
    expect(heightOf(ends([10, 60], [90, 110]), [10, 60, 90, 110])).toBe(35);
  });

  it("goes across from what is between the tails when no tail has room", () => {
    expect(heightOf(ends([90, 110]), [50, 90, 100, 110, 120])).toBe(70);
    expect(heightOf(ends([5, 25], [175, 195]), [5, 15, 25, 175, 185, 195])).toBe(100);
  });

  it("takes the widest space nearest the middle when the text fits nowhere", () => {
    const lines = [0, 18, 36, 54, 60, 78, 90, 108, 126, 144, 162, 180, 198];
    expect(heightOf(ends([0, 54], [60, 78], [90, 198]), lines)).toBe(99);
  });

  it("keeps clear of every line of every marking, on screen and on paper", () => {
    for (const design of DESIGNS) {
      const fitted = fittedOf(design);
      for (const marking of MARKINGS) {
        for (const figure of [layoutFigure(fitted, marking), printFigure(fitted, marking).figure]) {
          expect(figure.lapLabels).toHaveLength(1);
          expect(linesAcrossLabel(figure)).toEqual([]);
        }
      }
    }
  });

  it("keeps clear of the ruler's lines in a shrunk print's larger text", () => {
    const design = makeDesign({
      joint: secretJoint(0.5),
      layout: { type: "even", tails: 2 },
      width: 4,
      tailThickness: 2,
      pinThickness: 2,
    });
    const fitted = fittedOf(design);
    const { figure } = printFigure(fitted, "ruler");
    expect(figure.fontSize).toBeGreaterThan(fitted.dimensions.fontSize);
    expect(linesAcrossLabel(figure)).toEqual([]);
  });

  it("places the label for the text's size, moving it where larger text needs the room", () => {
    const fitted = fittedOf(
      makeDesign({ joint: HALF_BLIND, layout: { type: "graduated", tails: 4 } }),
    );
    const { design, sections, dimensions } = fitted;
    const at = (times: number): number | undefined =>
      drawingPlans(design, fitted, sections, times * dimensions.fontSize).ruler.view.lapNotes[0]
        ?.position[1];
    const widest = fitted.ruler.readings.tails[0];
    expect(at(1)).toBeGreaterThan(widest?.sides[1] ?? Number.NaN);
    expect(at(2.5)).toBeLessThan(widest?.sides[1] ?? Number.NaN);
  });
});
