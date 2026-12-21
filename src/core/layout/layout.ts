import { everyOf } from "../everyOf";

/** How wide the end pins are: half an interior pin, a full one, or a width given. */
export type EndPins = (typeof END_PINS)[number];

/** Every end pin choice. */
export const END_PINS = ["half", "full", "custom"] as const;

/** An end pin choice that sizes the end pins from the interior pins: half or full. */
export type EndPinRule = Exclude<EndPins, "custom">;

/** End pins sized from the interior pins: half or full. */
export interface RuleEndPins {
  /** The end pin choice; the joint's default, `CONFIG.endPins`, when left out. */
  readonly endPins?: EndPinRule | undefined;
  /** No width: the choice sizes the end pins. */
  readonly endPinWidth?: undefined;
}

/** End pins of a width given. */
export interface CustomEndPins {
  readonly endPins: "custom";
  /**
   * The end pins' baseline width in millimeters. In a random layout, below the narrowest end pin
   * the joint allows, it is widened to that pin.
   */
  readonly endPinWidth: number;
}

/** How a layout sizes its end pins. Only an edge that ends in a pin has an end pin. */
export type EndPinFields = RuleEndPins | CustomEndPins;

/** Fields shared by the layouts set by a tail count and an end pin choice. */
export type SpacedFields = EndPinFields & {
  /**
   * Number of full tails, not counting any half tails beside the miters; about one per
   * `CONFIG.tailSpacing` of dovetailed width, counting each half tail as half a tail, when left
   * out.
   */
  readonly tails?: number | undefined;
};

/** Equal tails between equal pins. */
export type EvenLayout = SpacedFields & {
  readonly type: "even";
  /** Interior pin width at the baseline; `CONFIG.pinWidthRatio` of the pin board when left out. */
  readonly pinWidth?: number | undefined;
};

/** Equal pins between tails that grow by a constant ratio toward the bottom edge. */
export type GraduatedLayout = SpacedFields & {
  readonly type: "graduated";
  /** Interior pin width at the baseline; `CONFIG.pinWidthRatio` of the pin board when left out. */
  readonly pinWidth?: number | undefined;
  /** Each tail's width relative to the one above it; `CONFIG.graduatedRatio` when left out. */
  readonly ratio?: number | undefined;
};

/** Seeded random pins and tails: the same seed always gives the same joint. */
export type RandomLayout = SpacedFields & {
  readonly type: "random";
  /** The seed; `CONFIG.randomSeed` when left out. */
  readonly seed?: number | undefined;
  /**
   * Whether every interior pin is the same width, `pinWidth`, so only the tails vary; on when
   * left out. Only with it off are `pinWidthMin` and `pinWidthMax` set.
   */
  readonly samePins?: boolean | undefined;
  /**
   * Every interior pin's width at the baseline when `samePins` is on, and only then. Left out,
   * `CONFIG.pinWidthRatio` of the pin board, but wide enough to keep `CONFIG.randomPinEnd` at the
   * end of the tail board. Below the narrowest interior pin the joint allows, it is widened to
   * that pin.
   */
  readonly pinWidth?: number | undefined;
  /**
   * Narrowest interior pin at the baseline, when `samePins` is off. Left out,
   * `CONFIG.randomLowRatio` of the default pin width, but wide enough to keep
   * `CONFIG.randomPinEnd` at the end of the tail board, and no wider than a widest pin that is set.
   * Set, it may be narrower, but below the narrowest interior pin the joint allows, it is widened
   * to that pin.
   */
  readonly pinWidthMin?: number | undefined;
  /**
   * Widest interior pin at the baseline, when `samePins` is off; `CONFIG.randomHighRatio` of the
   * default pin width when left out. Never narrower than the narrowest pin: below it, it is raised
   * to that pin.
   */
  readonly pinWidthMax?: number | undefined;
  /** How much tail widths vary, from 0 up to but not including 1; 0.5 when left out. */
  readonly variation?: number | undefined;
};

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

/** A layout set by a tail count and an end pin choice. */
export type SpacedLayout = EvenLayout | GraduatedLayout | RandomLayout;

/** How pins and tails are spaced across the width. */
export type Layout = SpacedLayout | CustomLayout;

/** The kind of layout. */
export type LayoutType = Layout["type"];

/** Every kind of layout, the default first. */
export const LAYOUT_TYPES = everyOf<LayoutType>()(["even", "graduated", "random", "custom"]);

/** How many full tails a layout sets: a custom layout's, or the count given, if any. */
export function tailCount(layout: Layout): number | undefined {
  return layout.type === "custom" ? layout.pinWidths.length - 1 : layout.tails;
}
