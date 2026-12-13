import { CONFIG } from "../config";
import type { RulerSpan } from "../drawing/rulerReadings";
import type { Span } from "../geometry/point";
import { DesignError } from "../design/designError";
import type { Units } from "../units/length";
import { formatLength } from "../units/length";
import { roundedUp } from "../units/length";
import { narrowestPin } from "./layoutDefaults";
import type { LayoutPlan } from "./layoutPlan";

/**
 * One pin or tail, located by its baseline edges along the joint width. A side that runs straight
 * along a board edge or a miter, as an end pin's or a half tail's outer side does, is square;
 * every other side slopes.
 */
export interface Part {
  /** Lower edge at the baseline, from the bottom of the board. */
  readonly low: number;
  /** Upper edge at the baseline, from the bottom of the board. */
  readonly high: number;
  /** Whether the lower side is straight: the bottom end pin or half tail. */
  readonly straightLow: boolean;
  /** Whether the upper side is straight: the top end pin or half tail. */
  readonly straightHigh: boolean;
}

/**
 * A part's lower and upper edges where each sloped side has moved inward by `inset`: a pin's
 * narrowing toward its narrow face, or with a negative inset, a tail's widening toward its end.
 */
export function edgesAt(part: Part, inset: number): Span {
  return [
    part.straightLow ? part.low : part.low + inset,
    part.straightHigh ? part.high : part.high - inset,
  ];
}

/** Pins and tails fitted across the dovetailed span of the joint, bottom to top. */
export interface PinLayout {
  readonly pins: ReadonlyArray<Part>;
  /** Each tail, bottom to top, any half tails included: the gaps between the pins. */
  readonly tails: ReadonlyArray<Part>;
  /**
   * A secret mitered joint's plain miters, bottom then top, in its half tails' places: square
   * along the edge and sloped beside the pin, but mitered through instead of dovetailed. Empty
   * for every other joint.
   */
  readonly plainMiters: ReadonlyArray<Part>;
  /**
   * How far each sloped side moves inward from the baseline to the pins' narrow face, which is
   * also how much each tail widens on each sloped side from its baseline to its end.
   */
  readonly inset: number;
  /** The ruler the tails' centers were fitted to the marks of, if any: the plan's. */
  readonly ruler: RulerSpan | undefined;
}

function tooNarrow(
  index: number,
  pin: Part,
  room: number,
  cutInset: number,
  units: Units,
): DesignError {
  const sloped = 2 - Number(pin.straightLow) - Number(pin.straightHigh);
  const needed = formatLength(roundedUp(narrowestPin(sloped, cutInset), units), units);
  const start = `pin ${index + 1} is ${formatLength(pin.high - pin.low, units)} at the baseline`;
  return new DesignError(
    `${start}, which leaves ${formatLength(Math.max(room, 0), units)} between the tails at the ` +
      `end of the tail board; make it at least ${needed} at the baseline to leave ` +
      `${formatLength(CONFIG.minGap, units)} to saw and chop`,
  );
}

function halfTailTooNarrow(index: number, width: number, units: Units): DesignError {
  return new DesignError(
    `tail ${index + 1}, a half tail, is ${formatLength(width, units)} at the baseline; make it ` +
      `at least ${formatLength(CONFIG.halfTailMinWidth, units)} ` +
      "to leave room to saw and chop its socket",
  );
}

/** Where a layout's pins and tails go across the joint, and how far its sloped sides move. */
export interface PinSpan {
  /** Where the pins and tails start, at the bottom of the span. */
  readonly start: number;
  /** Where they end, at the top of the span. */
  readonly end: number;
  /** How far each sloped side moves across the joint's depth. */
  readonly inset: number;
  /** How far each sloped side moves from the baseline to the tail board's end, proud included. */
  readonly cutInset: number;
}

/**
 * Fits a plan to the span from `start` to `end`. Tails share whatever width the pins leave, in
 * proportion to their weights; a half tail runs square to the end of the span. Plain miters take
 * the half tails' places, at their set width or else spaced like them. `inset` is how far each
 * sloped side moves across the joint's depth; `cutInset` is how far it moves from the baseline to
 * the end of the tail board, proud included. Throws a {@link DesignError} when the pins leave no
 * room for tails, a pin leaves less than the plan's smallest gap between the tails at the end of
 * the tail board, where it is sawn and chopped (with no gap, a pin may come to a point but not
 * cross), or a half tail is less than `CONFIG.halfTailMinWidth` at the baseline.
 */
export function resolvePins(
  plan: LayoutPlan,
  { start, end, inset, cutInset }: PinSpan,
  units: Units,
): PinLayout {
  const { bottom, top } = plan.halfTails;
  const set = plan.miterEdges?.width;
  const first = Number(bottom);
  const room = end - start - (set === undefined ? 0 : set * (first + Number(top)));
  const pinTotal = plan.pinWidths.reduce((sum, width) => sum + width, 0);
  const tailTotal = room - pinTotal;
  if (tailTotal <= 0) {
    throw new DesignError(
      `pins add up to ${formatLength(pinTotal, units)} at the baseline, leaving no room for ` +
        `tails in ${formatLength(room, units)}`,
    );
  }
  const shared =
    set === undefined
      ? plan.tailWeights
      : plan.tailWeights.slice(first, plan.tailWeights.length - Number(top));
  const largest = shared.reduce((most, weight) => Math.max(most, weight), 0);
  const weightTotal = shared.reduce((sum, weight) => sum + weight / largest, 0);
  const share = (index: number): number =>
    (tailTotal * ((plan.tailWeights[index] ?? 0) / largest)) / weightTotal;
  const mitered = plan.miterEdges !== undefined;
  const halfTail = (low: number, high: number, atBottom: boolean, index: number): Part => {
    if (!mitered && high - low < CONFIG.halfTailMinWidth - CONFIG.gapSlack) {
      throw halfTailTooNarrow(index, high - low, units);
    }
    return { low, high, straightLow: atBottom, straightHigh: !atBottom };
  };
  let position = start + (bottom ? (set ?? share(0)) : 0);
  const below = bottom ? [halfTail(start, position, true, 0)] : [];
  const last = plan.pinWidths.length - 1;
  const pins: Array<Part> = [];
  const tails: Array<Part> = [];
  let edge = start;
  for (const [index, width] of plan.pinWidths.entries()) {
    const endPin = index === last && !top;
    const low = endPin ? end - width : position;
    const pin: Part = {
      low,
      high: low + width,
      straightLow: index === 0 && !bottom,
      straightHigh: endPin,
    };
    const [cutLow, cutHigh] = edgesAt(pin, cutInset);
    if (cutHigh - cutLow < CONFIG.minGap - CONFIG.gapSlack) {
      throw tooNarrow(index, pin, cutHigh - cutLow, cutInset, units);
    }
    if (index > 0) {
      tails.push({ low: edge, high: pin.low, straightLow: false, straightHigh: false });
    }
    pins.push(pin);
    edge = pin.high;
    position = pin.high + share(index + first);
  }
  const above = top ? [halfTail(edge, end, false, below.length + tails.length)] : [];
  const { ruler } = plan;
  return mitered
    ? { pins, tails, plainMiters: [...below, ...above], inset, ruler }
    : { pins, tails: [...below, ...tails, ...above], plainMiters: [], inset, ruler };
}
