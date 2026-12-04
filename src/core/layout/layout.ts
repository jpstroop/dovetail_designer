/** How wide the end pins are: half an interior pin, or a full one. */
export type EndPins = "half" | "full";

/** Every end pin rule. */
export const END_PINS: ReadonlyArray<EndPins> = ["half", "full"];

/** Fields shared by the layouts set by a tail count and an end pin rule. */
export interface SpacedFields {
  /**
   * Number of full tails, not counting any half tails beside the miters; about one per 1 1⁄2″ of
   * dovetailed width, counting each half tail as half a tail, when left out.
   */
  readonly tails?: number | undefined;
  /**
   * The end pin rule; half, or full for a London layout, when left out. Only an edge that ends in
   * a pin has an end pin.
   */
  readonly endPins?: EndPins | undefined;
  /** The end pins' baseline width in millimeters, overriding `endPins`. */
  readonly endPinWidth?: number | undefined;
}

/** Equal tails between equal pins. */
export interface EvenLayout extends SpacedFields {
  readonly type: "even";
  /** Interior pin width at the baseline; half the pin board's thickness when left out. */
  readonly pinWidth?: number | undefined;
}

/** Equal pins between tails that grow by a constant ratio toward the bottom edge. */
export interface GraduatedLayout extends SpacedFields {
  readonly type: "graduated";
  /** Interior pin width at the baseline; half the pin board's thickness when left out. */
  readonly pinWidth?: number | undefined;
  /** Each tail's width relative to the one above it; 1.25 when left out. */
  readonly ratio?: number | undefined;
}

/** Narrow interior pins between wide, equal tails. */
export interface LondonLayout extends SpacedFields {
  readonly type: "london";
  /**
   * Interior pin width at the baseline; when left out, the narrowest that leaves 1⁄32″ between the
   * tails at the end of the tail board, rounded up to the next 1⁄32″ or 0.5 mm.
   */
  readonly pinWidth?: number | undefined;
}

/** Seeded random pins and tails: the same seed always gives the same joint. */
export interface RandomLayout extends SpacedFields {
  readonly type: "random";
  /** The seed; 1 when left out. */
  readonly seed?: number | undefined;
  /** Narrowest interior pin at the baseline; a quarter of the pin board's thickness when left out. */
  readonly pinWidthMin?: number | undefined;
  /** Widest interior pin at the baseline; three quarters of the pin board's thickness when left out. */
  readonly pinWidthMax?: number | undefined;
  /** How much tail widths vary, from 0 up to but not including 1; 0.5 when left out. */
  readonly variation?: number | undefined;
}

/**
 * Every pin's width given, with the tails sharing what's left by weight. Half tails beside the
 * miters don't change the pins: there is still one more pin than full tails, but a pin beside a
 * half tail slopes on both sides instead of being an end pin. Each half tail adds a tail weight.
 */
export interface CustomLayout {
  readonly type: "custom";
  /** Every pin's baseline width, bottom to top, any end pins included; at least two. */
  readonly pinWidths: ReadonlyArray<number>;
  /**
   * Each tail's relative width, bottom to top: one fewer than the pins, plus one for each half
   * tail, first for a half tail at the bottom edge and last for one at the top. Left out, each full
   * tail weighs 1 and each half tail 1⁄2.
   */
  readonly tailWeights?: ReadonlyArray<number> | undefined;
}

/** A layout set by a tail count and an end pin rule. */
export type SpacedLayout = EvenLayout | GraduatedLayout | LondonLayout | RandomLayout;

/** How pins and tails are spaced across the width. */
export type Layout = SpacedLayout | CustomLayout;

/** The kind of layout. */
export type LayoutType = Layout["type"];

/** Every kind of layout, the default first. */
export const LAYOUT_TYPES: ReadonlyArray<LayoutType> = [
  "even",
  "graduated",
  "london",
  "random",
  "custom",
];
