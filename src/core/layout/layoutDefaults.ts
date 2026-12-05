import { CONFIG } from "../config";
import type { HalfTails } from "../joint/halfTails";
import type { MiterEdges } from "../joint/halfTails";
import { halfTailCount } from "../joint/halfTails";
import { roundHalfEven } from "../roundHalfEven";
import type { Units } from "../units/length";
import type { EndPins } from "./layout";
import type { LayoutType } from "./layout";
import type { RandomLayout } from "./layout";
import type { SpacedLayout } from "./layout";

/** Sizes a layout falls back on for those it leaves out. */
export interface LayoutDefaults {
  /**
   * About one tail per 1 1⁄2″ of dovetailed width, at least one, counting each half tail as half
   * a tail, or each plain miter of a set width as the width it takes.
   */
  readonly tails: number;
  /** Half the pin board's thickness. */
  readonly pinWidth: number;
  /**
   * A London layout's interior pin width: the narrowest that leaves the smallest gap between the
   * tails at the end of the tail board, rounded up to the next 1⁄32″ or 0.5 mm.
   */
  readonly londonPinWidth: number;
  /** How far each sloped side moves from the baseline to the end of the tail board, proud too. */
  readonly cutInset: number;
  /** The design's units, for messages about these sizes. */
  readonly units: Units;
  /** The edges that end in a half tail instead of an end pin. */
  readonly halfTails: HalfTails;
  /** Whether the tails end in a miter, so pins may come to a point at the outer corner. */
  readonly endMiter: boolean;
  /** A secret mitered joint's plain miters in its half tails' places; none for other joints. */
  readonly miterEdges: MiterEdges | undefined;
}

/** The narrowest and widest random interior pins. */
export interface PinRange {
  readonly low: number;
  readonly high: number;
}

/**
 * The smallest gap a layout of the given kind leaves between tails at the end of the tail board,
 * where each pin is sawn and chopped: 1⁄32″ for London, 1⁄16″ for the rest, and none when the
 * tails end in a miter, where pins may come to a point.
 */
export function minGapOf(type: LayoutType, endMiter: boolean): number {
  if (endMiter) return CONFIG.endMiterMinGap;
  return type === "london" ? CONFIG.londonMinGap : CONFIG.minGap;
}

/**
 * The defaults for a joint whose pins and tails are laid out across `span` (the width less any
 * miters) on a pin board `pinThickness` thick, ending in half tails at the edges `halfTails`
 * names, with tails ending in a miter when `endMiter` says so, and with `miterEdges` taking the
 * half tails' places as plain miters. `cutInset` is how far each sloped side moves from the
 * baseline to the end of the tail board, proud included.
 */
export function layoutDefaults(
  span: number,
  pinThickness: number,
  cutInset: number,
  units: Units,
  halfTails: HalfTails,
  endMiter: boolean,
  miterEdges: MiterEdges | undefined,
): LayoutDefaults {
  const edges = halfTailCount(halfTails);
  const set = miterEdges?.width;
  const room =
    set === undefined
      ? span / CONFIG.tailSpacing - edges * CONFIG.halfTailShare
      : (span - edges * set) / CONFIG.tailSpacing;
  const step = CONFIG.londonPinStep[units];
  return {
    tails: Math.max(1, roundHalfEven(room)),
    pinWidth: pinThickness * CONFIG.pinWidthRatio,
    londonPinWidth:
      Math.ceil((minGapOf("london", endMiter) + 2 * cutInset) / step - CONFIG.sameLength) * step,
    cutInset,
    units,
    halfTails,
    endMiter,
    miterEdges,
  };
}

/** The number of tails a layout gets. */
export function tailCount(layout: SpacedLayout, defaults: LayoutDefaults): number {
  return layout.tails ?? defaults.tails;
}

/**
 * The random interior pin range a layout gets. A range end left out follows its default, moved
 * as far as needed to stay on its side of the other end.
 */
export function pinRange(layout: RandomLayout, defaults: LayoutDefaults): PinRange {
  const low = layout.pinWidthMin ?? defaults.pinWidth * CONFIG.randomLowRatio;
  const high = layout.pinWidthMax ?? defaults.pinWidth * CONFIG.randomHighRatio;
  if (layout.pinWidthMin === undefined) return { low: Math.min(low, high), high };
  return { low, high: layout.pinWidthMax === undefined ? Math.max(low, high) : high };
}

/**
 * The interior pin width a layout gets at the baseline: the middle of the range for a random
 * layout. End pins are sized from it.
 */
export function pinWidthOf(layout: SpacedLayout, defaults: LayoutDefaults): number {
  switch (layout.type) {
    case "even":
    case "graduated":
      return layout.pinWidth ?? defaults.pinWidth;
    case "london":
      return layout.pinWidth ?? defaults.londonPinWidth;
    case "random": {
      const { low, high } = pinRange(layout, defaults);
      return (low + high) / 2;
    }
  }
}

/** The end pin rule a kind of layout gets when it doesn't say: full for London, half for the rest. */
export function defaultEndPins(type: LayoutType): EndPins {
  return type === "london" ? "full" : "half";
}

/** The end pin rule a layout gets. */
export function endPinsOf(layout: SpacedLayout): EndPins {
  return layout.endPins ?? defaultEndPins(layout.type);
}

/** The baseline width of a layout's end pins. */
export function endPinWidthOf(layout: SpacedLayout, defaults: LayoutDefaults): number {
  if (layout.endPinWidth !== undefined) return layout.endPinWidth;
  const full = pinWidthOf(layout, defaults);
  return endPinsOf(layout) === "half" ? full / 2 : full;
}
