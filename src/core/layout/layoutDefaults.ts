import { CONFIG } from "../config";
import type { HalfTails } from "../joint/halfTails";
import type { MiterEdges } from "../joint/miterEdges";
import { halfTailCount } from "../joint/halfTails";
import type { Units } from "../units/length";
import { roundHalfEven } from "../units/roundHalfEven";
import type { EndPinRule } from "./layout";
import type { RandomLayout } from "./layout";
import type { SpacedLayout } from "./layout";

/** Sizes a layout falls back on for those it leaves out, and the board it is laid out on. */
export interface LayoutDefaults extends LayoutBoard {
  /**
   * About one tail per `CONFIG.tailSpacing` of dovetailed width, at least `CONFIG.fewestTails`
   * and at most `CONFIG.mostTails`, counting each half tail as `CONFIG.halfTailShare` of a tail,
   * or each plain miter of a set width as the width it takes.
   */
  readonly tails: number;
  /** `CONFIG.pinWidthRatio` of the pin board's thickness. */
  readonly pinWidth: number;
  /** The edges that end in a half tail instead of an end pin. */
  readonly halfTails: HalfTails;
  /** A secret mitered joint's plain miters in its half tails' places; none for other joints. */
  readonly miterEdges: MiterEdges | undefined;
  /** The end pin rule a layout follows when it gives none: the joint's `CONFIG.endPins`. */
  readonly endPins: EndPinRule;
}

/** Where a joint's pins and tails are laid out, and how its sloped sides run. */
export interface LayoutBoard {
  /** The width the pins and tails are laid out across: the joint's width less any miters. */
  readonly span: number;
  /** The joint's width from edge to edge, which a ruler is laid across. */
  readonly width: number;
  /** Where the span starts, from the bottom edge: the width of any bottom miter. */
  readonly spanStart: number;
  /** How far each sloped side moves across the joint's depth: from the baseline to a tail's end. */
  readonly inset: number;
  /**
   * How far each sloped side moves from the baseline to the end of the tail board, proud
   * included.
   */
  readonly cutInset: number;
  /** The units the design is shown in, whose ruler marks a random layout is fitted to. */
  readonly units: Units;
}

/** The narrowest and widest random interior pins. */
export interface PinRange {
  readonly low: number;
  readonly high: number;
}

/** What a joint's layout defaults are worked out from. */
export interface LayoutBasis extends LayoutBoard {
  readonly pinThickness: number;
  /** The edges that end in half tails. */
  readonly halfTails: HalfTails;
  /** Any plain miters taking the half tails' places. */
  readonly miterEdges: MiterEdges | undefined;
  /** The end pin rule a layout follows when it gives none. */
  readonly endPins: EndPinRule;
}

/**
 * The defaults for a joint whose pins and tails are laid out across its span, ending in half
 * tails at the edges it names, or plain miters in their places.
 */
export function layoutDefaults({
  pinThickness,
  halfTails,
  miterEdges,
  endPins,
  ...board
}: LayoutBasis): LayoutDefaults {
  const { span } = board;
  const edges = halfTailCount(halfTails);
  const set = miterEdges?.width;
  const room =
    set === undefined
      ? span / CONFIG.tailSpacing - edges * CONFIG.halfTailShare
      : (span - edges * set) / CONFIG.tailSpacing;
  return {
    ...board,
    tails: Math.min(CONFIG.mostTails, Math.max(CONFIG.fewestTails, roundHalfEven(room))),
    pinWidth: pinThickness * CONFIG.pinWidthRatio,
    halfTails,
    miterEdges,
    endPins,
  };
}

/** The number of tails a spaced layout gets: its own count, or the default. */
export function spacedTailCount(layout: SpacedLayout, defaults: LayoutDefaults): number {
  return layout.tails ?? defaults.tails;
}

/**
 * The narrowest pin at the baseline that leaves `end` between the tails at the end of the tail
 * board, `CONFIG.minGap` unless given, where each of its `slopedSides` sloped sides has moved
 * inward by `cutInset`.
 */
export function narrowestPin(
  slopedSides: number,
  cutInset: number,
  end: number = CONFIG.minGap,
): number {
  return end + slopedSides * cutInset;
}

function keepingEnd(defaults: LayoutDefaults): number {
  return narrowestPin(2, defaults.cutInset, CONFIG.randomPinEnd[defaults.units]);
}

function settingsRange(layout: RandomLayout, defaults: LayoutDefaults): PinRange {
  if (layout.samePins !== false) {
    const width = layout.pinWidth ?? Math.max(defaults.pinWidth, keepingEnd(defaults));
    return { low: width, high: width };
  }
  const low =
    layout.pinWidthMin ?? Math.max(defaults.pinWidth * CONFIG.randomLowRatio, keepingEnd(defaults));
  const high = layout.pinWidthMax ?? Math.max(low, defaults.pinWidth * CONFIG.randomHighRatio);
  return { low: layout.pinWidthMin === undefined ? Math.min(low, high) : low, high };
}

/**
 * The random interior pin range a layout gets. With `samePins` on, as it is when left out, both
 * ends are its pin width: the width given, or else the default pin width, but at least wide
 * enough to keep `CONFIG.randomPinEnd` at the end of the tail board. Otherwise, left out, the
 * narrowest pin is `CONFIG.randomLowRatio` of the default pin width, but at least wide enough to
 * keep `CONFIG.randomPinEnd` at the end of the tail board, and the widest is
 * `CONFIG.randomHighRatio` of it. A range end left out follows its default, moved as far as needed
 * to stay on its side of the other end. Neither end is narrower than the narrowest interior pin
 * the joint allows, sloped on both sides.
 */
export function pinRange(layout: RandomLayout, defaults: LayoutDefaults): PinRange {
  const { low, high } = settingsRange(layout, defaults);
  const least = Math.max(low, narrowestPin(2, defaults.cutInset));
  return { low: least, high: Math.max(high, least) };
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

function ruledEndPinWidth(layout: SpacedLayout, defaults: LayoutDefaults): number {
  if (layout.endPins === "custom") {
    return layout.endPinWidth;
  }
  const full = pinWidthOf(layout, defaults);
  return (layout.endPins ?? defaults.endPins) === "half" ? full / 2 : full;
}

/** The end pins a random layout tries, the one it wants first. */
export interface RandomEndPins {
  /**
   * End pins that keep as much at the end of the tail board as the narrowest interior pin does,
   * up to `CONFIG.randomPinEnd`, or custom ones at least the narrowest end pin the joint allows.
   */
  readonly wanted: number;
  /**
   * Plain half, full or custom end pins, at least the narrowest the joint allows, for where the
   * wanted ones keep the tails off a ruler's marks or leave them no room.
   */
  readonly least: number;
}

/**
 * The baseline widths of a random layout's end pins, sloped on one side: half or all of an
 * interior pin, or the width given for custom end pins, widened as {@link RandomEndPins} says.
 */
export function randomEndPins(layout: RandomLayout, defaults: LayoutDefaults): RandomEndPins {
  const { cutInset, units } = defaults;
  const width = ruledEndPinWidth(layout, defaults);
  const kept =
    layout.endPins === "custom"
      ? CONFIG.minGap
      : Math.min(CONFIG.randomPinEnd[units], pinRange(layout, defaults).low - 2 * cutInset);
  return {
    wanted: Math.max(width, narrowestPin(1, cutInset, kept)),
    least: Math.max(width, narrowestPin(1, cutInset)),
  };
}

/**
 * The baseline width of a layout's end pins: half or all of an interior pin, or the width given
 * for custom end pins, or the end pins a random layout wants first ({@link randomEndPins}).
 */
export function endPinWidthOf(layout: SpacedLayout, defaults: LayoutDefaults): number {
  return layout.type === "random"
    ? randomEndPins(layout, defaults).wanted
    : ruledEndPinWidth(layout, defaults);
}
