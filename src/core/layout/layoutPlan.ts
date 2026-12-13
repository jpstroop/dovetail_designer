import { CONFIG } from "../config";
import type { RulerSpan } from "../ruler/rulerSpan";
import type { HalfTails } from "../joint/halfTails";
import type { MiterEdges } from "../joint/miterEdges";
import { halfTailCount } from "../joint/halfTails";
import type { Layout } from "./layout";
import type { LayoutDefaults } from "./layoutDefaults";
import type { RandomLayout } from "./layout";
import type { SpacedLayout } from "./layout";
import { endPinWidthOf } from "./layoutDefaults";
import { randomEndPins } from "./layoutDefaults";
import { pinWidthOf } from "./layoutDefaults";
import { spacedTailCount } from "./layoutDefaults";
import { randomTails } from "./randomTails";
import type { TailPlacement } from "./randomTails";

const PLACEMENTS: ReadonlyArray<TailPlacement> = ["ruler", "free"];

/** Pin widths and relative tail sizes, before they are fitted to the board. */
export interface LayoutPlan {
  /** Each pin's width at the baseline, bottom to top, any end pins included. */
  readonly pinWidths: ReadonlyArray<number>;
  /** Each tail's relative width at the baseline, bottom to top, any half tails included. */
  readonly tailWeights: ReadonlyArray<number>;
  /** The edges that end in a half tail instead of an end pin. */
  readonly halfTails: HalfTails;
  /** A secret mitered joint's plain miters in its half tails' places; none for other joints. */
  readonly miterEdges: MiterEdges | undefined;
  /**
   * The ruler laid diagonally across the board that every tail's center, at the end of the tail
   * board, lands on a mark of; undefined unless the layout was fitted to one.
   */
  readonly ruler: RulerSpan | undefined;
}

/**
 * Full tails' weights, bottom to top, with a half tail's weight added at each edge `ends` names:
 * half the weight of the tail beside it.
 */
export function withHalfTailWeights(
  weights: ReadonlyArray<number>,
  ends: HalfTails,
): ReadonlyArray<number> {
  const half = (weight: number): number => weight * CONFIG.halfTailShare;
  const below = ends.bottom ? weights.slice(0, 1).map(half) : [];
  const above = ends.top ? weights.slice(-1).map(half) : [];
  return [...below, ...weights, ...above];
}

function equal(count: number): ReadonlyArray<number> {
  return Array.from({ length: count }, () => 1);
}

/**
 * The tail weights a custom layout with `pinCount` pins gets when it leaves them out: 1 for each
 * full tail and half that for each half tail.
 */
export function customTailWeights(pinCount: number, ends: HalfTails): ReadonlyArray<number> {
  return withHalfTailWeights(equal(pinCount - 1), ends);
}

function spacedPlan(
  defaults: LayoutDefaults,
  endPin: number,
  interior: ReadonlyArray<number>,
  tailWeights: ReadonlyArray<number>,
  ruler: RulerSpan | undefined,
): LayoutPlan {
  const end = [endPin];
  const ends = defaults.halfTails;
  return {
    pinWidths: [...(ends.bottom ? [] : end), ...interior, ...(ends.top ? [] : end)],
    tailWeights,
    halfTails: ends,
    miterEdges: defaults.miterEdges,
    ruler,
  };
}

function interiorCount(tails: number, defaults: LayoutDefaults): number {
  return tails - 1 + halfTailCount(defaults.halfTails);
}

function uniform(
  layout: SpacedLayout,
  defaults: LayoutDefaults,
  weights: ReadonlyArray<number>,
  endPin: number,
): LayoutPlan {
  const interior = Array.from({ length: interiorCount(weights.length, defaults) }, () =>
    pinWidthOf(layout, defaults),
  );
  return spacedPlan(
    defaults,
    endPin,
    interior,
    withHalfTailWeights(weights, defaults.halfTails),
    undefined,
  );
}

function randomPlan(
  layout: RandomLayout,
  defaults: LayoutDefaults,
  endPin: number,
  placement: TailPlacement,
): LayoutPlan | undefined {
  const random = randomTails(layout, defaults, endPin, placement);
  return random === undefined
    ? undefined
    : spacedPlan(defaults, endPin, random.pins, random.tails, random.ruler);
}

/**
 * The pins and tail weights a layout asks for, with `defaults` filling in what it leaves out. At
 * each edge the defaults name, a half tail takes the end pin's place, and the pin beside it slopes
 * on both sides like the interior pins. A random layout's {@link randomTails} are fitted with
 * the end pins it wants on a diagonal ruler's marks, or failing that, with the narrowest end pins
 * the joint allows on them, then with each off the ruler, in that order. Where its tails don't fit
 * at all, or on a joint with plain miters, it is laid out like an even layout with pins the middle
 * of its range and those narrowest end pins.
 */
export function planLayout(layout: Layout, defaults: LayoutDefaults): LayoutPlan {
  switch (layout.type) {
    case "even":
      return uniform(
        layout,
        defaults,
        equal(spacedTailCount(layout, defaults)),
        endPinWidthOf(layout, defaults),
      );
    case "graduated": {
      const tails = spacedTailCount(layout, defaults);
      const ratio = layout.ratio ?? CONFIG.graduatedRatio;
      const step = Math.min(ratio, 1 / ratio);
      const weights = Array.from(
        { length: tails },
        (_, index) => step ** (ratio < 1 ? tails - 1 - index : index),
      );
      return uniform(layout, defaults, weights, endPinWidthOf(layout, defaults));
    }
    case "random": {
      const { wanted, least } = randomEndPins(layout, defaults);
      const ends = wanted > least ? [wanted, least] : [least];
      for (const placement of PLACEMENTS) {
        for (const end of ends) {
          const plan = randomPlan(layout, defaults, end, placement);
          if (plan !== undefined) {
            return plan;
          }
        }
      }
      return uniform(layout, defaults, equal(spacedTailCount(layout, defaults)), least);
    }
    case "custom":
      return {
        pinWidths: layout.pinWidths,
        tailWeights:
          layout.tailWeights ?? customTailWeights(layout.pinWidths.length, defaults.halfTails),
        halfTails: defaults.halfTails,
        miterEdges: defaults.miterEdges,
        ruler: undefined,
      };
  }
}
