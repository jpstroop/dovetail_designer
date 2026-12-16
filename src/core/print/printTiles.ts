import type { Box } from "../drawing/figureBounds";
import type { Reach } from "../drawing/figureBounds";
import type { LayoutFigure } from "../drawing/layoutFigure";
import { shortNumber } from "../drawing/shortNumber";
import { CONFIG } from "../config";
import type { Span } from "../geometry/point";
import { placeSeams } from "./seams";

/** One printed page's window onto the figure, in millimeters. */
export interface Tile {
  readonly row: number;
  readonly column: number;
  readonly box: Box;
}

/** A line and crosses to line pages up by, in the figure's millimeters. */
export interface AlignmentMarks {
  /** Lines along the middle of each overlap, `[x1, y1, x2, y2]`. */
  readonly lines: ReadonlyArray<readonly [number, number, number, number]>;
  /** Crosses on those lines, `[x, y]`. */
  readonly crosses: ReadonlyArray<readonly [number, number]>;
}

/** The figure cut into pages, top row first, and the marks that line them up. */
export interface Tiling {
  readonly rows: number;
  readonly columns: number;
  readonly tiles: ReadonlyArray<Tile>;
  readonly marks: AlignmentMarks;
}

const { area: PAGE, overlap: OVERLAP, crossSpacing: CROSS_SPACING } = CONFIG.print;

function cuts(start: number, length: number, seams: ReadonlyArray<number>): ReadonlyArray<Span> {
  const half = OVERLAP / 2;
  const lows = [start, ...seams.map((seam) => seam - half)];
  const highs = [...seams.map((seam) => seam + half), start + length];
  return lows.flatMap((low, index) =>
    highs.slice(index, index + 1).map((high): Span => [low, high]),
  );
}

function across({ left, right }: Readonly<Reach>): Span {
  return [left, right];
}

function down({ top, bottom }: Readonly<Reach>): Span {
  return [top, bottom];
}

function stations(start: number, length: number): ReadonlyArray<number> {
  const steps = Math.max(1, Math.floor(length / CROSS_SPACING));
  const space = length / steps;
  return Array.from({ length: steps }, (_, index) => start + space * (index + 0.5));
}

/**
 * Cuts a figure into pages that overlap by `CONFIG.print.overlap`, or leaves it on one page when it
 * fits, keeping its joint and other parts whole where {@link placeSeams} can. Marks run along the
 * middle of every overlap, with crosses about `CONFIG.print.crossSpacing` apart, so the pages line
 * up when one is laid over the next.
 */
export function printTiles({ box, parts }: Pick<LayoutFigure, "box" | "parts">): Tiling {
  const { joint, marked, tails, views, notes, labels } = parts;
  const columnSeams = placeSeams(box.x, box.width, PAGE.width, {
    joint: across(joint),
    marked: across(marked),
    tails: [],
    views: views.map(across),
    texts: labels.map(across),
  });
  const rowSeams = placeSeams(box.y, box.height, PAGE.height, {
    joint: down(joint),
    marked: down(marked),
    tails,
    views: views.map(down),
    texts: [notes, ...labels.map(down)],
  });
  const columns = cuts(box.x, box.width, columnSeams);
  const rows = cuts(box.y, box.height, rowSeams);
  const right = box.x + box.width;
  const bottom = box.y + box.height;
  return {
    rows: rows.length,
    columns: columns.length,
    tiles: rows.flatMap(([top, low], row) =>
      columns.map(([left, far], column): Tile => ({
        row,
        column,
        box: {
          x: shortNumber(left),
          y: shortNumber(top),
          width: shortNumber(far - left),
          height: shortNumber(low - top),
        },
      })),
    ),
    marks: {
      lines: [
        ...columnSeams.map((x) => [x, box.y, x, bottom] as const),
        ...rowSeams.map((y) => [box.x, y, right, y] as const),
      ],
      crosses: [
        ...columnSeams.flatMap((x) => stations(box.y, box.height).map((y) => [x, y] as const)),
        ...rowSeams.flatMap((y) => stations(box.x, box.width).map((x) => [x, y] as const)),
      ],
    },
  };
}
