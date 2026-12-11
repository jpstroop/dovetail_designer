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
  /** Numbers written into SVG and CSS are rounded to this many parts of their unit. */
  numberParts: 10000,
  /** The media query that asks for reduced motion. */
  reducedMotion: "(prefers-reduced-motion: reduce)",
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
  /** The layout drawing's lines, arrows and spacing. */
  figure: {
    /** Room around everything drawn, in millimeters. */
    margin: 5,
    /** An arrowhead's length, as a fraction of the font size. */
    arrowRatio: 0.8,
    /** Half an arrowhead's width, as a fraction of its length. */
    arrowWidth: 0.2,
    /** The width of dimension lines, as a fraction of the font size. */
    lineRatio: 0.06,
    /** Room kept clear around a label, as a fraction of the font size. */
    padRatio: 0.3,
    /** The gap between a measured point and its extension line, as a fraction of the font size. */
    gapRatio: 0.4,
    /** The width of the boards' outlines and of hidden lines, in millimeters. */
    outlineWidth: 0.2,
    /** The width of the hatching lines, in millimeters. */
    hatchWidth: 0.12,
    /** The dash and gap of hidden lines, in millimeters, as an SVG dash array. */
    hiddenDashes: "1 0.6",
    /** How opaque the white over a sloped face is, to lighten it under its hatching. */
    slopedLighten: 0.55,
  },
  /** The layout drawing's hatching and stipple, the same on screen and in print. */
  hatching: {
    /** Space between hatching lines. */
    lineSpacing: 1.5,
    /** Space between the rows of a stipple's dots and between the dots in a row. */
    dotSpacing: DOT_SPACING,
    /** The least distance from a dot's center to the outline. */
    dotClearance: DOT_SPACING / 4,
    /** Each dot's radius. */
    dotRadius: 0.18,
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
    /** About how far apart the crosses that line pages up are along each overlap. */
    crossSpacing: 2 * CONFIG.inch,
    /** How far each arm of a cross reaches from its middle. */
    crossArm: 4,
  },
  /**
   * The calibration bar printed on each page, in its own units, with the rest of its drawing in
   * fractions of an inch.
   */
  calibration: {
    /** Each unit system's bar: its length, the space between ticks, and which ticks are labeled. */
    bars: {
      in: { length: 2, tick: 0.25, labelEvery: 1 },
      mm: { length: 50, tick: 5, labelEvery: 10 },
    },
    /** Room left and right of the bar. */
    inset: 0.1,
    /** The whole drawing's height. */
    height: 0.45,
    /** Where the bar's top is. */
    barTop: 0.05,
    /** The bar's thickness. */
    barHeight: 0.08,
    /** Where the ticks end below the bar: a short one, and a labeled one. */
    tickEnds: { short: 0.2, labeled: 0.3 },
    /** The ticks' line width. */
    tickWidth: 0.01,
    /** Where the labels' baseline is. */
    labelBaseline: 0.42,
    /** The labels' font size. */
    fontSize: 0.1,
  },
  /** The 3D view of the corner. */
  view3d: {
    /** The color of the boards' drawn edges. */
    edgeColor: 0x1f1a16,
    /** The color the canvas clears to, drawn fully transparent. */
    clearColor: 0x000000,
    /** The color of the lights. */
    lightColor: 0xffffff,
    /** The strength of the light that follows the camera. */
    keyLight: 2.4,
    /** The strength of the light that fills every side. */
    fillLight: 1.1,
    /** The wood's roughness, from 0 for a mirror to 1 for none. */
    roughness: 0.85,
    /** How metallic the wood looks: not at all. */
    metalness: 0,
    /** How far the boards' faces are pushed back in depth, so their edges draw over them. */
    edgeOffset: 1,
    /** The camera's vertical field of view, in degrees. */
    fieldOfView: 35,
    /** The camera's near and far planes before it first frames the corner. */
    clipping: { near: 1, far: 100000 },
    /** Once framed, the camera's near and far planes: its distance over and times this. */
    clipRatio: 100,
    /** The direction the camera looks from at the start, before it is normalized. */
    eye: [-1, -1, 0.9],
    /** Room around the corner when framed, as a multiple of its bounding sphere. */
    margin: 1.15,
    /** How long taking the corner apart, putting it together or resetting the view takes. */
    animationMs: 450,
  },
  /** Building the 3D view's triangles and edges from the corner's solids, in millimeters. */
  mesh: {
    /** How close two points, or a point and a line, must be to count as touching. */
    tolerance: 1e-4,
    /** Below this length a vector counts as none, with no direction. */
    flat: 1e-12,
    /** Normals are compared rounded to this many parts of a unit. */
    normalSnap: 1e3,
    /** The size of the grid cells points are sorted into to find them quickly. */
    cell: 1,
    /** A shift of the rounding grid, so round numbers don't sit on its boundaries. */
    gridShift: 1 / Math.PI,
  },
} as const;
