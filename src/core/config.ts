const INCH = 25.4;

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
  /** Board thickness when none is given: 3⁄4″. */
  boardThickness: 0.75 * INCH,
  /** Tail board species when none is given. */
  tailSpecies: "maple",
  /** Pin board species when none is given. */
  pinSpecies: "walnut",
  /** Slope run N of 1:N when none is given. */
  slope: 7,
  /** Suggested half-blind lap: this fraction of the pin board's thickness. */
  lapRatio: 0.25,
  /** A secret mitered joint's suggested lap: this fraction of the pin board's thickness, 1⁄4″ on 3⁄4″. */
  secretLapRatio: 1 / 3,
  /** Suggested miter: this fraction of the width the other miter leaves, at most the pin board's thickness. */
  miterRatio: 0.25,
  /** The smallest gap between tails at the end of the tail board, sawn and chopped: 1⁄16″. */
  minGap: INCH / 16,
  /** The smallest gap between tails at the end of the tail board in a London layout: 1⁄32″. */
  londonMinGap: INCH / 32,
  /**
   * The smallest gap between tails at the end of the tail board when the tails end in a miter, as
   * in a mitered half-blind joint: pins may come to a point at the outer corner, but not cross.
   */
  endMiterMinGap: 0,
  /** A London layout's suggested pin width is rounded up to this in each unit: 1⁄32″ or 0.5 mm. */
  londonPinStep: { in: INCH / 32, mm: 0.5 },
  /** About one tail for every this much dovetailed width: 1 1⁄2″. */
  tailSpacing: 1.5 * INCH,
  /** A half tail's share of the width, as a fraction of the tail beside it. */
  halfTailShare: 0.5,
  /** Interior pin width when none is given: this fraction of the pin board's thickness. */
  pinWidthRatio: 0.5,
  /** Each graduated tail's size relative to the one above it, when none is given. */
  graduatedRatio: 1.25,
  /** Random layout seed when none is given. */
  randomSeed: 1,
  /** Narrowest random interior pin when none is given: this fraction of the default pin width. */
  randomLowRatio: 0.5,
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
  /** Zooming the layout drawing on screen. */
  layoutZoom: {
    /** Each step of the zoom buttons and keys, and a double-click, zooms by this factor. */
    step: 1.5,
    /** The closest zoom, as a multiple of fitting the whole drawing. */
    max: 8,
    /** A pinch or Ctrl-scroll zooms by e to the power of this rate times its pixels. */
    wheelRate: 0.002,
    /** Pixels in a line, for a wheel that scrolls by lines. */
    wheelLine: 16,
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
    /** Smallest spacing between running distance labels. */
    ordinateGap: 1.3,
    /** Straight run of a running distance's extension line beyond the board, in column spacings. */
    run: 1,
    /** Straight part of a running distance's extension line beside its label, in column spacings. */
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
} as const;
