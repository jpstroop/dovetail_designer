import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import type { Reach } from "../../../src/core/drawing/figureBounds";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { Marking } from "../../../src/core/drawing/marks";
import { MARKINGS } from "../../../src/core/drawing/marks";
import type { Span } from "../../../src/core/geometry/point";
import type { Joint } from "../../../src/core/joint/joint";
import { JOINT_TYPES } from "../../../src/core/joint/joint";
import type { JointType } from "../../../src/core/joint/joint";
import type { Tiling } from "../../../src/core/print/printTiles";
import { printTiles } from "../../../src/core/print/printTiles";
import { UNITS } from "../../../src/core/units/length";
import { fittedOf } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const { area, overlap } = CONFIG.print;
const CLOSE = 1e-3;

const JOINTS: Readonly<Record<JointType, Joint>> = {
  through: { type: "through" },
  half_blind: { type: "half_blind", lap: inches(0.1875) },
  mitered: halfTailJoint(),
  mitered_half_blind: { type: "mitered_half_blind", top: inches(0.75) },
  secret_mitered: secretJoint(),
};

const WIDTHS = [3, 6, 7, 8, 12, 14, 20, 36];

function figureOf(design: Design, marking: Marking): LayoutFigure {
  return layoutFigure(fittedOf(design), marking);
}

function columnsOf({ tiles }: Tiling): ReadonlyArray<Span> {
  return tiles.filter(({ row }) => row === 0).map(({ box }): Span => [box.x, box.x + box.width]);
}

function rowsOf({ tiles }: Tiling): ReadonlyArray<Span> {
  return tiles
    .filter(({ column }) => column === 0)
    .map(({ box }): Span => [box.y, box.y + box.height]);
}

function holds(pages: ReadonlyArray<Span>, [low, high]: Span): boolean {
  return pages.some(([from, to]) => from <= low + CLOSE && to >= high - CLOSE);
}

function across({ left, right }: Readonly<Reach>): Span {
  return [left, right];
}

function down({ top, bottom }: Readonly<Reach>): Span {
  return [top, bottom];
}

function fullPages(length: number, page: number): number {
  return length <= page ? 1 : Math.ceil((length - overlap) / (page - overlap));
}

function canHold(
  [start, length]: readonly [number, number],
  page: number,
  [low, high]: Span,
): boolean {
  const count = fullPages(length, page);
  const step = page - overlap;
  return Array.from({ length: count }, (_, index) => index).some((index) => {
    const latest = start + index * step;
    const earliest = index === 0 ? start : start + length - (count - index) * step - overlap;
    return Math.max(earliest, high - page) <= Math.min(latest, low);
  });
}

describe("printTiles", () => {
  it("keeps a figure that fits on one page, without marks", () => {
    const figure = figureOf(makeDesign({ width: 4 }), "dimensions");
    const tiling = printTiles(figure);
    expect(tiling.tiles).toEqual([{ row: 0, column: 0, box: figure.box }]);
    expect(tiling.marks).toEqual({ lines: [], crosses: [] });
  });

  it("puts the joint, its dimensions, the end views and the steps each whole on a page", () => {
    const fitted = fittedOf(
      makeDesign({ joint: JOINTS.half_blind, layout: { type: "graduated", tails: 4 } }),
    );
    const figure = layoutFigure(fitted, "ruler");
    const tiling = printTiles(figure);
    expect([tiling.rows, tiling.columns]).toEqual([1, 2]);
    const columns = columnsOf(tiling);
    const { marked, joint, views, labels } = figure.parts;
    const right = Math.max(...views.map((view) => view.right));
    expect(holds(columns.slice(1), [marked.left, right])).toBe(true);
    expect(tiling.marks.lines[0]?.[0]).toBeLessThan(joint.left);
    const texts = new Set(fitted.ruler.steps.map(({ text }) => text));
    const steps = labels.filter((_, index) => texts.has(figure.marks.labels[index]?.text ?? ""));
    expect(steps).toHaveLength(texts.size);
    expect(steps.every((step) => holds(columns.slice(0, 1), across(step)))).toBe(true);
  });

  it("keeps the steps and notes under the board whole on one row", () => {
    const layout = { type: "graduated", tails: 4 } as const;
    const figure = figureOf(makeDesign({ joint: JOINTS.through, layout, width: 7 }), "ruler");
    const tiling = printTiles(figure);
    expect(tiling.rows).toBeGreaterThan(1);
    expect(holds(rowsOf(tiling), figure.parts.notes)).toBe(true);
  });

  it("cuts a wide joint between its tails", () => {
    const figure = figureOf(makeDesign({ width: 14, layout: { type: "even" } }), "dimensions");
    const { marks, rows } = printTiles(figure);
    expect(rows).toBeGreaterThan(1);
    const seams = marks.lines.filter(([, from, , to]) => from === to).map(([, y]) => y);
    const { tails } = figure.parts;
    expect(seams.length).toBe(rows - 1);
    expect(seams.some((y) => tails.some(([low, high]) => y > low && y < high))).toBe(false);
  });

  describe.each(JOINT_TYPES)("of a %s joint", (type) => {
    const cases = UNITS.flatMap((units) =>
      MARKINGS.flatMap((marking) => WIDTHS.map((width) => ({ units, marking, width }))),
    );

    it.each(cases)("cuts $width inches with $marking in $units", ({ units, marking, width }) => {
      const design = makeDesign({ joint: JOINTS[type], layout: { type: "even" }, units, width });
      const figure = figureOf(design, marking);
      const { box, parts } = figure;
      const tiling = printTiles(figure);
      const axes = [
        {
          pages: columnsOf(tiling),
          line: [box.x, box.width],
          page: area.width,
          whole: [across(parts.joint), across(parts.marked)],
          seams: tiling.marks.lines.filter(([x1, , x2]) => x1 === x2).map(([x]) => x),
        },
        {
          pages: rowsOf(tiling),
          line: [box.y, box.height],
          page: area.height,
          whole: [down(parts.joint), down(parts.marked)],
          seams: tiling.marks.lines.filter(([, y1, , y2]) => y1 === y2).map(([, y]) => y),
        },
      ] as const;
      for (const { pages, line, page, whole, seams } of axes) {
        expect(pages).toHaveLength(fullPages(line[1], page));
        expect(pages[0]?.[0]).toBe(line[0]);
        expect(pages.at(-1)?.[1]).toBeCloseTo(line[0] + line[1], 3);
        expect(pages.every(([from, to]) => to - from <= page + CLOSE)).toBe(true);
        expect(seams).toHaveLength(pages.length - 1);
        seams.forEach((seam, index) => {
          expect(pages[index]?.[1]).toBeCloseTo(seam + overlap / 2, 3);
          expect(pages[index + 1]?.[0]).toBeCloseTo(seam - overlap / 2, 3);
          expect(pages[index + 2]?.[0] ?? Infinity).toBeGreaterThan(seam + overlap / 2 - CLOSE);
        });
        const [joint, marked] = whole;
        expect(holds(pages, joint)).toBe(canHold(line, page, joint));
        if (canHold(line, page, joint)) {
          expect(holds(pages, marked)).toBe(canHold(line, page, marked));
        }
      }
    });
  });

  it("spaces crosses along every seam, one at the least", () => {
    const tiling = printTiles(figureOf(makeDesign({ width: 20 }), "dimensions"));
    const { lines, crosses } = tiling.marks;
    for (const [x1, y1, x2, y2] of lines) {
      const on = crosses.filter(([x, y]) => (x1 === x2 ? x === x1 : y === y1));
      const length = Math.hypot(x2 - x1, y2 - y1);
      expect(on.length).toBeGreaterThanOrEqual(Math.floor(length / CONFIG.print.crossSpacing));
      expect(on.every(([x, y]) => x >= x1 && x <= x2 && y >= y1 && y <= y2)).toBe(true);
    }
  });

  it("puts one cross on a seam shorter than the crosses' spacing", () => {
    const figure = figureOf(makeDesign({ width: 20 }), "none");
    const { marks } = printTiles({ ...figure, box: { ...figure.box, height: 20 } });
    const [line] = marks.lines;
    expect(marks.crosses.filter(([x]) => x === line?.[0])).toEqual([
      [line?.[0], figure.box.y + 10],
    ]);
  });
});
