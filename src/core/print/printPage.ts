import { CONFIG } from "../config";
import { viewBoxOf } from "../drawing/figureBounds";
import { figureMarkup } from "../drawing/figureMarkup";
import type { Marking } from "../drawing/marks";
import type { Markup } from "../drawing/markup";
import { markup } from "../drawing/markup";
import { shortNumber } from "../drawing/shortNumber";
import type { Fitted } from "../evaluate";
import type { PageFit } from "./pageFit";
import { scaleNote } from "./pageFit";
import { printFigure } from "./printFigure";

/** The printed layout: one US letter page, with its heading's words and the whole drawing. */
export interface PrintPage extends PageFit {
  readonly title: string;
  /** The lines describing the joint, as sentences. */
  readonly about: string;
  /** The scale in words, with a warning not to trace a shrunk drawing. */
  readonly scaleNote: string;
  /** The drawing: an `<svg>` sized in inches to print at `scale`. */
  readonly drawing: Markup;
}

/** A length in millimeters as an SVG or CSS length in inches, such as `0.85in`. */
export function inchLength(millimeters: number): string {
  return `${shortNumber(millimeters / CONFIG.inch)}in`;
}

/**
 * The printed page of a fitted joint's layout with the marking asked for, headed by the lines
 * describing the joint: at full size when it fits below the heading, otherwise shrunk to fit, with
 * larger text where shrinking would leave it under `CONFIG.print.leastText` high.
 */
export function printPage(fitted: Fitted, marking: Marking): PrintPage {
  const { figure, orientation, scale } = printFigure(fitted, marking);
  const { box } = figure;
  return {
    orientation,
    title: "Dovetail layout",
    about: `${fitted.summary.lines.join(". ")}.`,
    scale,
    scaleNote: scaleNote(scale, marking),
    drawing: markup(
      "svg",
      {
        class: "print-drawing",
        width: inchLength(box.width * scale),
        height: inchLength(box.height * scale),
        viewBox: viewBoxOf(box),
        role: "img",
        "aria-label": "Printed layout",
      },
      figureMarkup(figure),
    ),
  };
}
