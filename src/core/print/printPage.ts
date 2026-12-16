import { CONFIG } from "../config";
import { figureMarkup } from "../drawing/figureMarkup";
import type { Box } from "../drawing/figureBounds";
import { viewBoxOf } from "../drawing/figureBounds";
import type { LayoutFigure } from "../drawing/layoutFigure";
import type { Markup } from "../drawing/markup";
import { markup } from "../drawing/markup";
import { shortNumber } from "../drawing/shortNumber";

/** Which way up a US letter page is read: its long side upright, or turned on its side. */
export type PageOrientation = keyof typeof CONFIG.print.area;

/** The printed layout: one US letter page, with its heading's words and the whole drawing. */
export interface PrintPage {
  readonly orientation: PageOrientation;
  readonly title: string;
  /** The lines describing the joint, as sentences. */
  readonly about: string;
  /** The drawing's size on paper as a fraction of full size: 1, or less when shrunk to fit. */
  readonly scale: number;
  /**
   * The scale in words: "Full size.", or a percentage to two figures, at most 99% so that a shrunk
   * drawing never claims to be full size, with a warning not to trace it.
   */
  readonly scaleNote: string;
  /** The drawing: an `<svg>` sized in inches to print at `scale`. */
  readonly drawing: Markup;
}

/** A length in millimeters as an SVG or CSS length in inches, such as `0.85in`. */
export function inchLength(millimeters: number): string {
  return `${shortNumber(millimeters / CONFIG.inch)}in`;
}

function scaleIn({ width, height }: Box, orientation: PageOrientation): number {
  const area = CONFIG.print.area[orientation];
  return Math.min(1, area.width / width, area.height / height);
}

function scaleNoteOf(scale: number): string {
  if (scale === 1) {
    return "Full size.";
  }
  const percent = Number(Math.min(scale * 100, 99).toPrecision(2));
  return `Scale: ${percent}%. Use the measurements, don’t trace.`;
}

/**
 * The printed page of a figure, headed by `lines` describing the joint: at full size when it fits
 * below the heading, otherwise shrunk to fit. The page is portrait unless the drawing prints
 * larger in landscape.
 */
export function printPage(figure: LayoutFigure, lines: ReadonlyArray<string>): PrintPage {
  const { box } = figure;
  const portrait = scaleIn(box, "portrait");
  const landscape = scaleIn(box, "landscape");
  const orientation = landscape > portrait ? "landscape" : "portrait";
  const scale = Math.max(portrait, landscape);
  return {
    orientation,
    title: "Dovetail layout",
    about: `${lines.join(". ")}.`,
    scale,
    scaleNote: scaleNoteOf(scale),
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
