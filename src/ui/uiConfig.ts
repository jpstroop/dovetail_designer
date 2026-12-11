import { CONFIG } from "../core/config";

const DOT_SPACING = 1.2;

/**
 * Every setting the UI uses that isn't a slider's range, in one place. Lengths are in
 * millimeters.
 */
export const UI = {
  /** How long a message that isn't an error stays before it fades, in milliseconds. */
  messageMs: 6000,
  /** Where the chosen theme is kept between visits. */
  themeStorageKey: "dovetail-designer-theme",
  /** The layout drawing's hatching and stipple, the same on screen and in print. */
  hatching: {
    /** Space between hatching lines. */
    lineSpacing: 1.5,
    /** Space between the rows of a stipple's dots and between the dots in a row. */
    dotSpacing: DOT_SPACING,
    /** The least distance from a dot's center to the outline. */
    dotClearance: DOT_SPACING / 4,
  },
  /** The printed layout. */
  print: {
    /** The paper, by its CSS page size. */
    sheet: { name: "letter", width: 8.5 * CONFIG.inch, height: 11 * CONFIG.inch },
    /** The page's margin on every side. */
    margin: 0.5 * CONFIG.inch,
    /** The height of each page's heading, above the drawing. */
    head: 0.85 * CONFIG.inch,
    /** The part of each page the drawing fills: the page within its margins, less the heading. */
    area: { width: 7.5 * CONFIG.inch, height: 9 * CONFIG.inch },
    /** How much neighboring pages share, to tape them together. */
    overlap: 0.75 * CONFIG.inch,
  },
} as const;
