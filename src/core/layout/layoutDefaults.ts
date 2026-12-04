import { CONFIG } from "../config";
import type { HalfTails } from "../joint/halfTails";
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
   * a tail.
   */
  readonly tails: number;
  /** Half the pin board's thickness. */
  readonly pinWidth: number;
  /** The design's units, for messages about these sizes. */
  readonly units: Units;
  /** The edges that end in a half tail beside a miter instead of an end pin. */
  readonly halfTails: HalfTails;
}

/** The narrowest and widest random interior pins. */
export interface PinRange {
  readonly low: number;
  readonly high: number;
}

/**
 * The defaults for a joint whose pins and tails are laid out across `span` (the width less any
 * miters) on a pin board `pinThickness` thick, ending in half tails at the edges `halfTails`
 * names.
 */
export function layoutDefaults(
  span: number,
  pinThickness: number,
  units: Units,
  halfTails: HalfTails,
): LayoutDefaults {
  const halves = halfTailCount(halfTails) * CONFIG.halfTailShare;
  return {
    tails: Math.max(1, roundHalfEven(span / CONFIG.tailSpacing - halves)),
    pinWidth: pinThickness * CONFIG.pinWidthRatio,
    units,
    halfTails,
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
      return layout.pinWidth ?? CONFIG.londonPinWidth;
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
