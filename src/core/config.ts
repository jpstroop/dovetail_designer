import type { SpeciesKey } from "./boards/species";
import type { Marking } from "./drawing/marks";
import type { JointType } from "./joint/joint";
import type { EndPinRule } from "./layout/layout";

const INCH = 25.4;

const POINTS_PER_INCH = 72;

const DOT_SPACING = 1.2;

const LETTER_WIDTH_INCHES = 8.5;

const LETTER_HEIGHT_INCHES = 11;

const MARGIN_INCHES = 0.5;

const HEAD_INCHES = 0.95;

const PRINTED_HEIGHT_INCHES = 9.95;

/**
 * Every default, threshold and ratio the core uses, in one place. Lengths are in millimeters;
 * ratios are fractions of the length named beside them.
 */
export const CONFIG = {
  /** Millimeters in an inch. */
  inch: INCH,
  /** Two lengths closer than this are the same, for rounding and shared edges. */
  sameLength: 1e-6,
  /** Slack for the smallest gap between tails, so an exact fit passes. */
  gapSlack: 1e-9,
  /**
   * Slack when fitting random tails to a ruler's marks, under `gapSlack` so tails fitted to them
   * still pass.
   */
  fitSlack: 1e-10,
  /** The longest length a design can work out to: 1000″, far beyond any joint. */
  longest: 1000 * INCH,
  /** The most tails a design can lay out, so working it out stays quick. */
  mostTails: 1000,
  /** The flattest slope run N of 1:N a design can work out, so its sloped sides stay finite. */
  flattestSlope: 0.001,
  /** The units a design is written and shown in when none are given. */
  units: "in",
  /** The width of the design a first visit starts with: 6″. */
  startWidth: 6 * INCH,
  /** Board thickness when none is given: 3⁄4″. */
  boardThickness: 0.75 * INCH,
  /** Tail board species when none is given. */
  tailSpecies: "ash" satisfies SpeciesKey,
  /** Pin board species when none is given. */
  pinSpecies: "walnut" satisfies SpeciesKey,
  /** Slope run N of 1:N when none is given. */
  slope: 7,
  /** How far exposed pins and tails stand proud when none is given. */
  proud: 0,
  /** Suggested half-blind lap: this fraction of the pin board's thickness. */
  lapRatio: 0.25,
  /**
   * A secret mitered joint's suggested lap: this fraction of the pin board's thickness, 1⁄4″ on
   * 3⁄4″.
   */
  secretLapRatio: 1 / 3,
  /**
   * Suggested miter: this fraction of the width the other miter leaves, at most the pin board's
   * thickness.
   */
  miterRatio: 0.25,
  /** The smallest gap between tails at the end of the tail board, sawn and chopped: 1⁄64″. */
  minGap: INCH / 64,
  /** The narrowest half tail at the baseline, leaving room to saw and chop its socket: 1⁄16″. */
  halfTailMinWidth: INCH / 16,
  /** The fewest tails a spaced layout works out to. */
  fewestTails: 1,
  /** The fewest pins a custom layout takes. */
  fewestPins: 2,
  /** A custom layout's tail weight when none is given. */
  tailWeight: 1,
  /** About one tail for every this much dovetailed width: 1 1⁄2″. */
  tailSpacing: 1.5 * INCH,
  /** A half tail's share of the width, as a fraction of the tail beside it. */
  halfTailShare: 0.5,
  /**
   * Each joint's end pin rule when none is given: end pins half the width of an interior pin, or
   * as wide as one on half-blind and mitered half-blind joints.
   */
  endPins: {
    through: "half",
    half_blind: "full",
    mitered: "half",
    mitered_half_blind: "full",
    secret_mitered: "half",
  } satisfies Readonly<Record<JointType, EndPinRule>>,
  /** A mitered joint's miter style when none is given: a half pin beside each miter. */
  miterStyle: "half_pin",
  /** What the layout drawing marks on the boards until another marking is chosen. */
  marking: "dimensions" satisfies Marking,
  /** Interior pin width when none is given: this fraction of the pin board's thickness. */
  pinWidthRatio: 0.5,
  /** Each graduated tail's size relative to the one above it, when none is given. */
  graduatedRatio: 1.25,
  /** Random layout seed when none is given. */
  randomSeed: 1,
  /** How many seeds a random layout is offered, from 0 up. */
  seeds: 1000,
  /** Narrowest random interior pin when none is given: this fraction of the default pin width. */
  randomLowRatio: 0.5,
  /**
   * The least a random pin keeps at its narrow end, at the end of the tail board, unless its
   * width is set narrower: 1⁄8″, or 3 mm, so no pin tapers to a needle.
   */
  randomPinEnd: { in: INCH / 8, mm: 3 },
  /** Widest random interior pin when none is given: this fraction of the default pin width. */
  randomHighRatio: 1.5,
  /** How much random tails vary when not given. */
  randomVariation: 0.5,
  /** A proud end's chamfer is at most this fraction of the narrowest proud end. */
  chamferFitRatio: 0.45,
  /** A proud end's chamfer is at most this fraction of the proud. */
  chamferProudRatio: 0.9,
  /** The chamfer when none is given: this fraction of the proud, made smaller to fit. */
  chamferDefaultRatio: 0.5,
  /** Each board runs past the joint by this fraction of the width. */
  extensionRatio: 0.6,
  /** The exploded tail board moves away by this fraction of the width. */
  explodeRatio: 0.25,
  /** The layout drawing shows this fraction of the width of the tail board beyond the joint. */
  reachRatio: 0.35,
  /** The smallest length shown, as parts of each unit: 1⁄64″, or 0.1 mm. */
  shownParts: { in: 64, mm: 10 },
  /** Where the layout drawing's views beside the main one sit. */
  views: {
    /** Room for the pin board's end view's dimensions, in dimension column spacings. */
    pinEndSpacings: 2,
    /** How far right of the main view's dimensions the column of end views starts, in spacings. */
    columnSpacings: 6,
    /** The least space between the dimensions and the column of end views, in spacings. */
    dimensionsSpacings: 1,
    /** The least space between the top end and the bottom end, one above the other, in spacings. */
    endSpacings: 1,
    /** Space between the column of end views and the rebated ends, in spacings. */
    rebatedSpacings: 2,
    /** How far each board runs past the corner in the end views: this fraction of the pin board. */
    stubRatio: 0.5,
    /**
     * How far the rebated ends draw the tail board from the pin board: this fraction of the
     * thicker board, plus the stub.
     */
    apartRatio: 0.5,
  },
  /** The ruler laid diagonally across the tail board to find each tail's center and sides. */
  ruler: {
    /** The spans tried are whole numbers of these: half inches, or centimeters. */
    spanStep: { in: INCH / 2, mm: 10 },
    /** The shortest span, as a multiple of the board's width, so the ruler lies at a clear slant. */
    shortest: 1.25,
    /** The longest span, as a multiple of the board's width, so the ruler isn't laid too steeply. */
    longest: 2,
    /** The marks center readings may round to, coarsest first, before the finest `readingStep`. */
    marks: { in: [INCH / 2, INCH / 4, INCH / 8, INCH / 16], mm: [5, 1] },
    /**
     * The most separate stretches a random tail's edge may be found in when fitting tails to a
     * ruler's marks, so the search stays quick: past it, that ruler won't do. Boards up to 48″ stay
     * under it.
     */
    mostStretches: 256,
    /** The most spans of ruler, shortest first, that random tails are fitted to the marks of. */
    randomSpans: 8,
    /** The marks random tails' centers are fitted to: 1⁄4″, which take in the 1⁄2″ ones, or 5 mm. */
    randomMarks: { in: INCH / 4, mm: 5 },
    /**
     * The finest marks center readings round to, and what center-to-side distances are shown to
     * the nearest of: 1⁄32″, or 0.5 mm.
     */
    readingStep: { in: INCH / 32, mm: 0.5 },
    /** The farthest a rounded center reading may carry off the true center on the board. */
    tolerance: { in: INCH / 64, mm: 0.25 },
    /** Gap between the ruler's lines and their readings, as a fraction of the font size. */
    gap: 0.5,
    /** How far past the edges the ruler's 0 and span sit, as a fraction of the font size. */
    lift: 0.75,
  },
  /** Sizes of the layout drawing's dimensions, as fractions of its font size unless noted. */
  dimensions: {
    /** Font size as a fraction of the joint width. */
    fontRatio: 1 / 50,
    /** Average glyph width. */
    glyphWidth: 0.62,
    /** Room a label needs on its dimension line beyond its text. */
    labelAllowance: 1.6,
    /** Spacing between columns of dimensions. */
    columnSpacing: 2.2,
    /** Line spacing of the notes. */
    noteSpacing: 1.6,
    /** Gap between a dimension line and a label moved beside it. */
    outsideGap: 0.9,
    /** How far a leader runs straight out from its dimension line, past the extension lines. */
    leaderRun: 0.8,
    /** How far across a leader slants from that run to its size. */
    leaderSlant: 0.8,
    /** How far past the inner edge of an end pin a leader's size sits. */
    leaderRise: 0.8,
    /** Spacing between sizes stacked on leaders past the same end pin. */
    leaderStep: 1.3,
    /** Spacing below which two sizes beside the same chain print over each other. */
    crowdedSpacing: 0.96,
    /** Smallest spacing between running distance labels. */
    ordinateGap: 1.3,
    /** Straight run of a running distance's extension line beyond the board, in column spacings. */
    run: 1,
    /**
     * Straight part of a running distance's extension line beside its label, in column
     * spacings.
     */
    stub: 0.3,
    /** Bent part of a running distance's extension line, in column spacings. */
    jog: 0.7,
    /** How far the top edge's running distance, 0, sits above the edge, clear of it. */
    topLift: 0.7,
    /** Where the run of arrows crosses the straight part beside the labels, as a fraction of it. */
    runAt: 0.5,
    /** Gap between a running distance's extension line and its label. */
    textGap: 0.3,
  },
  /** Numbers written into SVG and CSS are rounded to this many parts of their unit. */
  numberParts: 10000,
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
    /** A US letter page, as the stylesheet's page rule sets it. */
    page: { width: LETTER_WIDTH_INCHES * INCH, height: LETTER_HEIGHT_INCHES * INCH },
    /** The margin on every side of a US letter page, as the stylesheet's page rule sets it. */
    margin: MARGIN_INCHES * INCH,
    /** The height of the page's heading, above the drawing, with the space above its text. */
    head: HEAD_INCHES * INCH,
    /**
     * The most the drawing fills, below the heading: in portrait, and in landscape, which is
     * turned sideways on the same sheet. Each stops a little short of the sheet's bottom margin, so
     * that no printer rounds it onto a second sheet.
     */
    area: {
      portrait: {
        width: (LETTER_WIDTH_INCHES - 2 * MARGIN_INCHES) * INCH,
        height: (PRINTED_HEIGHT_INCHES - HEAD_INCHES) * INCH,
      },
      landscape: {
        width: PRINTED_HEIGHT_INCHES * INCH,
        height: (LETTER_WIDTH_INCHES - 2 * MARGIN_INCHES - HEAD_INCHES) * INCH,
      },
    },
    /** The least height of a shrunk drawing's text on paper: 7 points. */
    leastText: (7 * INCH) / POINTS_PER_INCH,
    /** How far past `leastText` enlarged text aims, as a ratio, so that few tries reach it. */
    textRoom: 1.02,
    /** The most times the drawing is laid out again with larger text to reach `leastText`. */
    textTries: 12,
    /** The heading's scale ratio is rounded to this many parts of 1: two decimal places. */
    ratioParts: 100,
    /**
     * The printed colors, as the stylesheet sets them: lines and text, and the white under hidden
     * lines and over sloped faces.
     */
    colors: { ink: "#000000", light: "#ffffff" },
    /** The printed text's font, the shared sans-serif. */
    font: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
  },
} as const;
