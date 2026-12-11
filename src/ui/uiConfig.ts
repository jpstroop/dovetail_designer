import { CONFIG } from "../core/config";

const DOT_SPACING = 1.2;

const LETTER_WIDTH_INCHES = 8.5;

const MARGIN_INCHES = 0.5;

/**
 * Every setting the UI uses that isn't a slider's range, in one place. Lengths are in
 * millimeters.
 */
export const UI = {
  /** How long a message that isn't an error stays before it fades, in milliseconds. */
  messageMs: 6000,
  /** Where the chosen theme is kept between visits. */
  themeStorageKey: "dovetail-designer-theme",
  /** Zooming the layout drawing on screen. */
  zoom: {
    /** Each step of the zoom buttons and keys, and a double-click, zooms by this factor. */
    step: 1.5,
    /** The closest zoom, as a multiple of fitting the whole drawing. */
    max: 8,
    /** A pinch or Ctrl-scroll zooms by e to the power of this rate times its pixels. */
    wheelRate: 0.002,
    /** Pixels in a line, for a wheel that scrolls by lines. */
    wheelLine: 16,
  },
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
    /** The margin on every side of a US letter page, as the stylesheet's page rule sets it. */
    margin: MARGIN_INCHES * CONFIG.inch,
    /** The height of each page's heading, above the drawing. */
    head: 0.85 * CONFIG.inch,
    /** The most of each page the drawing fills: the page within its margins, below the heading. */
    area: {
      width: (LETTER_WIDTH_INCHES - 2 * MARGIN_INCHES) * CONFIG.inch,
      height: 9 * CONFIG.inch,
    },
    /** How much neighboring pages share, to tape them together. */
    overlap: 0.75 * CONFIG.inch,
  },
} as const;
