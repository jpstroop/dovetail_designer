import { CONFIG } from "../../core/config";
import type { Box } from "../drawing/layoutFigure";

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

/** A US letter page's printable area with half-inch margins, less room for the page heading. */
export const PAGE = { width: 7.5 * CONFIG.inch, height: 9 * CONFIG.inch } as const;

/** How much neighboring pages share, to tape them together. */
export const OVERLAP = 0.75 * CONFIG.inch;

const CROSS_SPACING = 2 * CONFIG.inch;

function count(length: number, page: number): number {
  return length <= page ? 1 : Math.ceil((length - OVERLAP) / (page - OVERLAP));
}

function seams(start: number, pages: number, page: number): ReadonlyArray<number> {
  return Array.from(
    { length: pages - 1 },
    (_, index) => start + (index + 1) * (page - OVERLAP) + OVERLAP / 2,
  );
}

function stations(start: number, length: number): ReadonlyArray<number> {
  const steps = Math.max(1, Math.floor(length / CROSS_SPACING));
  const space = length / steps;
  return Array.from({ length: steps }, (_, index) => start + space * (index + 0.5));
}

/**
 * Cuts a figure into pages that overlap by {@link OVERLAP}, or leaves it on one page when it
 * fits. Marks run along the middle of every overlap, with crosses every 2″ or so, so the pages
 * line up when one is laid over the next.
 */
export function printTiles(box: Box): Tiling {
  const columns = count(box.width, PAGE.width);
  const rows = count(box.height, PAGE.height);
  const width = Math.min(box.width, PAGE.width);
  const height = Math.min(box.height, PAGE.height);
  const tiles = Array.from({ length: rows * columns }, (_, index): Tile => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    return {
      row,
      column,
      box: {
        x: box.x + column * (PAGE.width - OVERLAP),
        y: box.y + row * (PAGE.height - OVERLAP),
        width,
        height,
      },
    };
  });
  const across = seams(box.x, columns, PAGE.width);
  const down = seams(box.y, rows, PAGE.height);
  const right = box.x + box.width;
  const bottom = box.y + box.height;
  return {
    rows,
    columns,
    tiles,
    marks: {
      lines: [
        ...across.map((x) => [x, box.y, x, bottom] as const),
        ...down.map((y) => [box.x, y, right, y] as const),
      ],
      crosses: [
        ...across.flatMap((x) => stations(box.y, box.height).map((y) => [x, y] as const)),
        ...down.flatMap((y) => stations(box.x, box.width).map((x) => [x, y] as const)),
      ],
    },
  };
}
