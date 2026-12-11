import { CONFIG } from "../config";
import type { HalfTails } from "../joint/halfTails";
import type { MiterEdges } from "../joint/miterEdges";
import { halfTailCount } from "../joint/halfTails";
import { roundHalfEven } from "../units/roundHalfEven";
import type { RandomLayout } from "./layout";
import type { SpacedLayout } from "./layout";

/** Sizes a layout falls back on for those it leaves out. */
export interface LayoutDefaults {
  /**
   * About one tail per `CONFIG.tailSpacing` of dovetailed width, at least `CONFIG.fewestTails`
   * and at most `CONFIG.mostTails`, counting each half tail as `CONFIG.halfTailShare` of a tail,
   * or each plain miter of a set width as the width it takes.
   */
  readonly tails: number;
  /** `CONFIG.pinWidthRatio` of the pin board's thickness. */
  readonly pinWidth: number;
  /** How far each sloped side moves from the baseline to the end of the tail board, proud too. */
  readonly cutInset: number;
  /** The edges that end in a half tail instead of an end pin. */
  readonly halfTails: HalfTails;
  /** A secret mitered joint's plain miters in its half tails' places; none for other joints. */
  readonly miterEdges: MiterEdges | undefined;
}

/** The narrowest and widest random interior pins. */
export interface PinRange {
  readonly low: number;
  readonly high: number;
}

/** What a joint's layout defaults are worked out from. */
export interface LayoutBasis {
  /** The width the pins and tails are laid out across: the joint's width less any miters. */
  readonly span: number;
  readonly pinThickness: number;
  /**
   * How far each sloped side moves from the baseline to the end of the tail board, proud
   * included.
   */
  readonly cutInset: number;
  /** The edges that end in half tails. */
  readonly halfTails: HalfTails;
  /** Any plain miters taking the half tails' places. */
  readonly miterEdges: MiterEdges | undefined;
}

/**
 * The defaults for a joint whose pins and tails are laid out across its span, ending in half
 * tails at the edges it names, or plain miters in their places.
 */
export function layoutDefaults({
  span,
  pinThickness,
  cutInset,
  halfTails,
  miterEdges,
}: LayoutBasis): LayoutDefaults {
  const edges = halfTailCount(halfTails);
  const set = miterEdges?.width;
  const room =
    set === undefined
      ? span / CONFIG.tailSpacing - edges * CONFIG.halfTailShare
      : (span - edges * set) / CONFIG.tailSpacing;
  return {
    tails: Math.min(CONFIG.mostTails, Math.max(CONFIG.fewestTails, roundHalfEven(room))),
    pinWidth: pinThickness * CONFIG.pinWidthRatio,
    cutInset,
    halfTails,
    miterEdges,
  };
}

/** The number of tails a spaced layout gets: its own count, or the default. */
export function spacedTailCount(layout: SpacedLayout, defaults: LayoutDefaults): number {
  return layout.tails ?? defaults.tails;
}

/**
 * The random interior pin range a layout gets. A range end left out follows its default, moved
 * as far as needed to stay on its side of the other end.
 */
export function pinRange(layout: RandomLayout, defaults: LayoutDefaults): PinRange {
  const low = layout.pinWidthMin ?? defaults.pinWidth * CONFIG.randomLowRatio;
  const high = layout.pinWidthMax ?? defaults.pinWidth * CONFIG.randomHighRatio;
  if (layout.pinWidthMin === undefined) {
    return { low: Math.min(low, high), high };
  }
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
    case "random": {
      const { low, high } = pinRange(layout, defaults);
      return (low + high) / 2;
    }
  }
}

/**
 * The baseline width of a layout's end pins: half or all of an interior pin, or the width given
 * for custom end pins.
 */
export function endPinWidthOf(layout: SpacedLayout, defaults: LayoutDefaults): number {
  if (layout.endPins === "custom") {
    return layout.endPinWidth;
  }
  const full = pinWidthOf(layout, defaults);
  return (layout.endPins ?? CONFIG.endPins) === "half" ? full / 2 : full;
}
