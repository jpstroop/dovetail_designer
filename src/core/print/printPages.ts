import { CONFIG } from "../config";
import { figureMarkup } from "../drawing/figureMarkup";
import { viewBoxOf } from "../drawing/figureBounds";
import type { LayoutFigure } from "../drawing/layoutFigure";
import type { Markup } from "../drawing/markup";
import { markup } from "../drawing/markup";
import { shortNumber } from "../drawing/shortNumber";
import type { Units } from "../units/length";
import { calibrationMarkup } from "./calibration";
import { calibrationNote } from "./calibration";
import type { AlignmentMarks } from "./printTiles";
import type { Tile } from "./printTiles";
import { printTiles } from "./printTiles";

/** One printed page: its heading's words and its part of the drawing at full size. */
export interface PrintPage {
  readonly tile: Tile;
  readonly title: string;
  /** The lines describing the joint, as sentences. */
  readonly about: string;
  /** Full size, and for one of several pages, which it is and how the pages go together. */
  readonly placement: string;
  /** The page's part of the drawing: an `<svg>` sized in inches to print at full size. */
  readonly drawing: Markup;
}

/**
 * The printed layout: the drawing at full size on one US letter page, or tiled across several that
 * overlap, with the calibration bar and its note that each page's heading shows.
 */
export interface PrintedLayout {
  readonly pages: ReadonlyArray<PrintPage>;
  readonly calibration: Markup;
  readonly calibrationNote: string;
}

const CROSS = CONFIG.print.crossArm;

/** A length in millimeters as an SVG or CSS length in inches, such as `0.85in`. */
export function inchLength(millimeters: number): string {
  return `${shortNumber(millimeters / CONFIG.inch)}in`;
}

function alignment(marks: AlignmentMarks, lineWidth: number): Markup {
  return markup("g", { class: "alignment", "stroke-width": lineWidth }, [
    ...marks.lines.map(([x1, y1, x2, y2]) => markup("line", { class: "seam", x1, y1, x2, y2 })),
    ...marks.crosses.map(([x, y]) =>
      markup("path", {
        class: "cross",
        d: `M ${x - CROSS},${y} L ${x + CROSS},${y} M ${x},${y - CROSS} L ${x},${y + CROSS}`,
      }),
    ),
  ]);
}

/**
 * The printed layout of a figure, its pages headed by `lines` describing the joint, with a
 * calibration bar in `units`. Pages after the first carry marks to line them up by.
 */
export function printPages(
  figure: LayoutFigure,
  lines: ReadonlyArray<string>,
  units: Units,
): PrintedLayout {
  const tiling = printTiles(figure.box);
  const count = tiling.tiles.length;
  const shapes = figureMarkup(figure);
  const marks = count > 1 ? [alignment(tiling.marks, figure.lineWidth)] : [];
  const about = `${lines.join(". ")}.`;
  return {
    pages: tiling.tiles.map((tile, index) => ({
      tile,
      title: "Dovetail layout",
      about,
      placement:
        count === 1
          ? "Full size."
          : `Full size, page ${index + 1} of ${count}: row ${tile.row + 1}, ` +
            `column ${tile.column + 1} of ${tiling.rows} by ${tiling.columns}. ` +
            "Lay each page over the next so the crosses meet, then tape them together.",
      drawing: markup(
        "svg",
        {
          class: "print-tile",
          width: inchLength(tile.box.width),
          height: inchLength(tile.box.height),
          viewBox: viewBoxOf(tile.box),
          role: "img",
          "aria-label": count === 1 ? "Full-size layout" : `Full-size layout, page ${index + 1}`,
        },
        [...shapes, ...marks],
      ),
    })),
    calibration: calibrationMarkup(units),
    calibrationNote: calibrationNote(units),
  };
}
