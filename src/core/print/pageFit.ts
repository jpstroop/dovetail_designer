import { CONFIG } from "../config";
import type { Box } from "../drawing/figureBounds";
import type { Marking } from "../drawing/marks";

/** Which way up a US letter page is read: its long side upright, or turned on its side. */
export type PageOrientation = keyof typeof CONFIG.print.area;

/** How a drawing goes on one US letter page. */
export interface PageFit {
  readonly orientation: PageOrientation;
  /** The drawing's size on paper as a fraction of full size: 1, or less when shrunk to fit. */
  readonly scale: number;
}

function scaleIn({ width, height }: Pick<Box, "width" | "height">, page: PageOrientation): number {
  const area = CONFIG.print.area[page];
  return Math.min(1, area.width / width, area.height / height);
}

/**
 * Fits a drawing below the page's heading: at full size when there is room, otherwise shrunk. The
 * page is portrait unless the drawing prints larger in landscape.
 */
export function pageFit(box: Pick<Box, "width" | "height">): PageFit {
  const portrait = scaleIn(box, "portrait");
  const landscape = scaleIn(box, "landscape");
  return landscape > portrait
    ? { orientation: "landscape", scale: landscape }
    : { orientation: "portrait", scale: portrait };
}

/**
 * A scale in words, as a ratio to at most two decimal places: "Scale: 1:1." at full size, and
 * otherwise 1:1.01 or more, so that a shrunk drawing never claims to be full size, with a warning
 * not to trace it, and to use the measurements when the marking shows any.
 */
export function scaleNote(scale: number, marking: Marking): string {
  if (scale === 1) {
    return "Scale: 1:1.";
  }
  const parts = CONFIG.print.ratioParts;
  const ratio = Math.max(parts + 1, Math.round(parts / scale)) / parts;
  const warning = marking === "none" ? "Don’t trace." : "Use the measurements, don’t trace.";
  return `Scale: 1:${ratio}. ${warning}`;
}
