import { CONFIG } from "../config";
import { DesignError } from "../designError";
import type { Units } from "../units/length";
import { formatLength } from "../units/length";
import { roundedUp } from "../units/length";
import type { LayoutPlan } from "./layoutPlan";

/**
 * One pin, located by its baseline edges along the joint width. An end pin's outer side runs
 * straight along the board edge; every other side slopes.
 */
export interface Pin {
  /** Lower edge at the baseline, from the bottom of the board. */
  readonly low: number;
  /** Upper edge at the baseline, from the bottom of the board. */
  readonly high: number;
  /** Whether the lower side is straight: the bottom end pin. */
  readonly straightLow: boolean;
  /** Whether the upper side is straight: the top end pin. */
  readonly straightHigh: boolean;
}

/** A pair of edges along the joint width, lower first. */
export type Span = readonly [number, number];

/** A pin's lower and upper edges where each sloped side has moved inward by `inset`. */
export function pinEdgesAt(pin: Pin, inset: number): Span {
  return [
    pin.straightLow ? pin.low : pin.low + inset,
    pin.straightHigh ? pin.high : pin.high - inset,
  ];
}

/** Pins fitted across the dovetailed span of the joint, bottom to top. */
export interface PinLayout {
  readonly pins: ReadonlyArray<Pin>;
  /** Each tail's baseline edges, bottom to top: the gaps between the pins. */
  readonly tails: ReadonlyArray<Span>;
  /**
   * How far each sloped side moves inward from the baseline to the pins' narrow face, which is
   * also how much each tail widens on each side from its baseline to its end.
   */
  readonly inset: number;
}

function tooNarrow(
  index: number,
  pin: Pin,
  room: number,
  cutInset: number,
  units: Units,
): DesignError {
  const sloped = 2 - Number(pin.straightLow) - Number(pin.straightHigh);
  const needed = formatLength(roundedUp(CONFIG.minGap + sloped * cutInset, units), units);
  return new DesignError(
    `pin ${index + 1} is ${formatLength(pin.high - pin.low, units)} at the baseline, which ` +
      `leaves ${formatLength(Math.max(room, 0), units)} between the tails at the end of the ` +
      `tail board; make it at least ${needed} at the baseline to leave ` +
      `${formatLength(CONFIG.minGap, units)} to saw and chop`,
  );
}

/**
 * Fits a plan to the span from `start` to `end`. Tails share whatever width the pins leave, in
 * proportion to their weights. `inset` is how far each sloped side moves across the joint's
 * depth; `cutInset` is how far it moves from the baseline to the end of the tail board, proud
 * included. Throws a {@link DesignError} when the pins leave no room for tails, or a pin leaves
 * less than 1⁄16″ between the tails at the end of the tail board, where it is sawn and chopped.
 */
export function resolvePins(
  plan: LayoutPlan,
  start: number,
  end: number,
  inset: number,
  cutInset: number,
  units: Units,
): PinLayout {
  const span = end - start;
  const pinTotal = plan.pinWidths.reduce((sum, width) => sum + width, 0);
  const tailTotal = span - pinTotal;
  if (tailTotal <= 0) {
    throw new DesignError(
      `pins add up to ${formatLength(pinTotal, units)} at the baseline, leaving no room for ` +
        `tails in ${formatLength(span, units)}`,
    );
  }
  const weightTotal = plan.tailWeights.reduce((sum, weight) => sum + weight, 0);
  const last = plan.pinWidths.length - 1;
  const pins: Array<Pin> = [];
  const tails: Array<Span> = [];
  let position = start;
  plan.pinWidths.forEach((width, index) => {
    const low = index === last ? end - width : position;
    const pin: Pin = {
      low,
      high: low + width,
      straightLow: index === 0,
      straightHigh: index === last,
    };
    const [cutLow, cutHigh] = pinEdgesAt(pin, cutInset);
    if (cutHigh - cutLow < CONFIG.minGap - CONFIG.gapSlack) {
      throw tooNarrow(index, pin, cutHigh - cutLow, cutInset, units);
    }
    const below = pins.at(-1);
    if (below !== undefined) tails.push([below.high, pin.low]);
    pins.push(pin);
    position = pin.high + (tailTotal * (plan.tailWeights[index] ?? 0)) / weightTotal;
  });
  return { pins, tails, inset };
}
