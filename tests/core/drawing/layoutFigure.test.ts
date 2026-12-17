import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Point2 } from "../../../src/core/geometry/point";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import { labelCorners } from "../../../src/core/drawing/marks";
import { MARKINGS } from "../../../src/core/drawing/marks";
import type { Design } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { printFigure } from "../../../src/core/print/printFigure";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const fitted = fittedOf(makeDesign({ proud: 1 / 16 }));
const all = layoutFigure(fitted, "dimensions");
const distances = layoutFigure(fitted, "distances");

function pathPoints(paths: ReadonlyArray<string>): ReadonlyArray<Point2> {
  return paths.flatMap((path) =>
    [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((match): Point2 => [
      Number(match[1]),
      Number(match[2]),
    ]),
  );
}

const HALF_BLIND: Joint = { type: "half_blind", lap: inches(0.1875) };

const LAYOUTS: ReadonlyArray<Layout> = [
  { type: "even" },
  { type: "even", tails: 1 },
  { type: "even", tails: 6 },
  { type: "graduated" },
  { type: "graduated", tails: 4 },
  { type: "random" },
  { type: "custom", pinWidths: [0.25, 0.5, 0.375, 0.25].map(inches), tailWeights: [1, 2, 1.5] },
];

function lappedDesigns(width: number): ReadonlyArray<Design> {
  return [
    ...LAYOUTS.map((layout) => makeDesign({ joint: HALF_BLIND, layout, width })),
    makeDesign({ joint: secretJoint(), layout: { type: "even" }, width }),
  ];
}

const CROWDED = makeDesign({
  joint: HALF_BLIND,
  layout: {
    type: "even",
    tails: 12,
    pinWidth: inches(0.125),
    endPins: "custom",
    endPinWidth: inches(0.125),
  },
  width: 2,
  pinThickness: 0.5,
});

const THICK_SECRET = makeDesign({
  joint: secretJoint(0.5),
  layout: { type: "even", tails: 2 },
  width: 4,
  tailThickness: 2,
  pinThickness: 2,
});

const WIDE_GRADUATED = makeDesign({
  joint: HALF_BLIND,
  layout: { type: "graduated" },
  width: 36,
  tailThickness: 2,
  pinThickness: 2,
});

function linesAtLapLabel(figure: LayoutFigure): ReadonlyArray<string> {
  const { lapLabels, marks, fontSize } = figure;
  const corners = lapLabels.flatMap((label) => labelCorners(label, fontSize));
  const pad = fontSize * CONFIG.figure.padRatio - 1e-3;
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  return marks.lines.filter((line) => {
    const points = pathPoints([line]);
    return (
      Math.max(...points.map(([x]) => x)) > Math.min(...xs) - pad &&
      Math.min(...points.map(([x]) => x)) < Math.max(...xs) + pad &&
      Math.max(...points.map(([, y]) => y)) > Math.min(...ys) - pad &&
      Math.min(...points.map(([, y]) => y)) < Math.max(...ys) + pad
    );
  });
}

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

  it("keeps every face and mark a margin inside its box, touching it on the left", () => {
    const margin = CONFIG.figure.margin;
    const shown = [all, distances, layoutFigure(fitted, "none"), layoutFigure(fitted, "ruler")];
    for (const figure of shown) {
      const { box, tails, pins, dotted, marks } = figure;
      const points = pathPoints([...tails, ...pins, ...dotted, ...marks.lines, ...marks.arrows]);
      for (const [x, y] of points) {
        expect(x).toBeGreaterThanOrEqual(box.x + margin - 1e-6);
        expect(x).toBeLessThanOrEqual(box.x + box.width - margin + 1e-6);
        expect(y).toBeGreaterThanOrEqual(box.y + margin - 1e-6);
        expect(y).toBeLessThanOrEqual(box.y + box.height - margin + 1e-6);
      }
      expect(Math.min(...points.map(([x]) => x))).toBeCloseTo(box.x + margin, 3);
    }
  });

  it("draws no marks for none, and fits its box to what is shown", () => {
    const bare = layoutFigure(fitted, "none");
    expect(bare.marks).toEqual({ lines: [], arrows: [], labels: [] });
    expect(bare.box.width).toBeLessThan(distances.box.width);
    expect(distances.box.width).toBeLessThan(all.box.width);
    expect(bare.box.height).toBeLessThan(all.box.height);
    const width = fitted.design.width;
    const [key] = bare.titles;
    expect(bare.box.y).toBeCloseTo(-width - 5, 3);
    expect(bare.box.y + bare.box.height).toBeCloseTo((key?.y ?? 0) + bare.fontSize / 2 + 5, 3);
  });

  it("dots the pin board unfilled, clear of the lap's label", () => {
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const figure = layoutFigure(lapped, "none");
    expect(figure.dotted).toHaveLength(1);
    expect(figure.dotted[0]).toMatch(/^M .* Z$/);
    const [label] = figure.lapLabels;
    expect(label).toMatchObject({ text: "Lap", anchor: "middle", angle: 90 });
    expect(label?.x).toBeCloseTo(-inches(0.125), 3);
    expect(label?.y).toBeCloseTo(-(lapped.view.lapNotes[0]?.position[1] ?? 0), 3);
    const dots = [...figure.dots.matchAll(/M (-?[\d.]+),(-?[\d.]+) a ([\d.]+)/g)].map(
      (match): readonly [number, number] => [Number(match[1]) + Number(match[3]), Number(match[2])],
    );
    expect(dots.length).toBeGreaterThan(100);
    const along = (3 * CONFIG.dimensions.glyphWidth * figure.fontSize) / 2;
    const across = figure.fontSize / 2;
    const onLabel = dots.filter(
      ([x, y]) => Math.abs(x - (label?.x ?? 0)) < across && Math.abs(y - (label?.y ?? 0)) < along,
    );
    expect(onLabel).toEqual([]);
    expect(all.dotted).toHaveLength(fitted.view.dotted.length);
    expect(all.dots).not.toBe("");
    expect(all.lapLabels).toEqual([]);
  });

  it.each([
    ...[4, 6, 12, 18, 24, 30, 36].map(
      (width) => [`${width}″ boards`, lappedDesigns(width)] as const,
    ),
    ["crowded tails", [CROWDED]] as const,
    ["a thick secret mitered joint", [THICK_SECRET]] as const,
  ])("stops the ruler's lines at the lap's label on %s, on screen and on paper", (_, designs) => {
    for (const design of designs) {
      const lapped = fittedOf(design);
      for (const figure of [layoutFigure(lapped, "ruler"), printFigure(lapped, "ruler").figure]) {
        expect(figure.lapLabels).toHaveLength(1);
        expect(linesAtLapLabel(figure)).toEqual([]);
      }
    }
  });

  it("takes a tail's center line up again past the lap's label", () => {
    const lapped = fittedOf(
      makeDesign({ joint: HALF_BLIND, layout: { type: "graduated", tails: 4 } }),
    );
    const figure = layoutFigure(lapped, "ruler");
    const [label] = figure.lapLabels;
    const { carries } = lapped.ruler;
    const carry = carries.find(([, [, v]]) => Math.abs(v + (label?.y ?? 0)) < figure.fontSize / 2);
    const [start, center] = carry?.[0] ?? [];
    const parts = [...new Set(figure.marks.lines)]
      .map((line) => pathPoints([line]))
      .filter((points) => points.every(([, y]) => Math.abs(y + (center ?? 0)) < 1e-3))
      .map((points) => points.map(([x]) => x));
    const room = figure.fontSize * (0.5 + CONFIG.figure.padRatio);
    expect(parts).toHaveLength(2);
    expect(parts[0]?.[0]).toBeCloseTo(start ?? Number.NaN, 3);
    expect(parts[0]?.[1]).toBeCloseTo((label?.x ?? 0) - room, 2);
    expect(parts[1]?.[0]).toBeCloseTo((label?.x ?? 0) + room, 2);
    expect(parts[1]?.[1]).toBeGreaterThan(0);
  });

  it("keeps the lap's label across from the tail end nearest the middle, whatever the marking", () => {
    for (const design of [...lappedDesigns(6), CROWDED, WIDE_GRADUATED]) {
      const lapped = fittedOf(design);
      const middle = lapped.design.width / 2;
      const nearest = Math.min(
        ...lapped.sections.tails.map(([, , high, low]) =>
          Math.abs((high[1] + low[1]) / 2 - middle),
        ),
      );
      const places = MARKINGS.map((marking) => layoutFigure(lapped, marking).lapLabels[0]?.y);
      expect(new Set(places).size).toBe(1);
      expect(Math.abs(-(places[0] ?? 0) - middle)).toBeCloseTo(nearest, 3);
    }
  });

  it("keys the fills whatever the marking, right under whatever notes show", () => {
    const { key } = fitted.dimensions;
    const at = (figure: LayoutFigure): number | undefined =>
      figure.titles.find(({ text }) => text === "Dotted areas are the pin board")?.y;
    expect(at(layoutFigure(fitted, "none"))).toBeCloseTo(-key.at[1], 3);
    expect(at(distances)).toBeCloseTo(-key.at[1], 3);
    expect(at(all)).toBeCloseTo(-key.at[1] + key.notes * key.step, 3);
  });

  it("draws the ruler on a tail board reaching far enough left to take it", () => {
    const ruler = layoutFigure(fitted, "ruler");
    const bare = layoutFigure(fitted, "none");
    expect(ruler.marking).toBe("ruler");
    expect(ruler.tails).toHaveLength(bare.tails.length);
    expect(ruler.tails[0]).not.toBe(bare.tails[0]);
    expect(ruler.box.x).toBeLessThan(bare.box.x);
    const [first] = pathPoints([ruler.tails[0] ?? ""]);
    expect(first?.[0]).toBeCloseTo(fitted.ruler.view.tails[0]?.[0]?.[0] ?? Number.NaN, 3);
  });

  it("draws the ruler's views, its title at its outline and the pin board's end moved clear", () => {
    const mitered = fittedOf(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const ruler = layoutFigure(mitered, "ruler");
    const bare = layoutFigure(mitered, "none");
    const [main, pinEnd] = ruler.titles;
    expect(main?.text).toBe("Tail board, outside face");
    expect(main?.x).toBeCloseTo(mitered.ruler.view.tails[0]?.[0]?.[0] ?? Number.NaN, 3);
    expect(main?.x).toBeLessThan(bare.titles[0]?.x ?? Number.NaN);
    expect(main?.y).toBe(bare.titles[0]?.y);
    expect(pinEnd?.text).toBe("Pin board, end");
    expect(pinEnd?.x).toBeGreaterThan(bare.titles[1]?.x ?? Number.NaN);
    expect(ruler.pins).toHaveLength(bare.pins.length);
    expect(ruler.pins[0]).not.toBe(bare.pins[0]);
    expect(ruler.box.width).toBeGreaterThan(bare.box.width);
  });

  it("keys the fills right under the ruler's steps", () => {
    const { key } = fitted.dimensions;
    const ruler = layoutFigure(fitted, "ruler");
    const keyLine = ruler.titles.find(({ text }) => text === "Dotted areas are the pin board");
    expect(keyLine?.y).toBeCloseTo(-key.at[1] + fitted.ruler.steps.length * key.step, 3);
  });

  it("titles every view and keys every fill and dashed line of a half-blind joint", () => {
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const figure = layoutFigure(lapped, "none");
    expect(figure.titles.map(({ text }) => text)).toEqual([
      "Tail board, outside face",
      "Top end",
      "Bottom end",
      "Dotted areas are the pin board",
      "Dashed lines are hidden edges",
    ]);
    expect(figure.keys).toEqual(lapped.view.keys);
    expect(figure.hiddenLines).toMatch(/^M .* M .*$/);
    expect(all.hiddenLines).toBe("");
  });
});
