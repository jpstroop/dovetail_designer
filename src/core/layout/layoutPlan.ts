import { CONFIG } from "../config";
import type { RulerSpan } from "../drawing/rulerReadings";
import type { HalfTails } from "../joint/halfTails";
import type { MiterEdges } from "../joint/miterEdges";
import { halfTailCount } from "../joint/halfTails";
import type { Layout } from "./layout";
import type { LayoutDefaults } from "./layoutDefaults";
import type { SpacedLayout } from "./layout";
import { endPinWidthOf } from "./layoutDefaults";
import { pinWidthOf } from "./layoutDefaults";
import { spacedTailCount } from "./layoutDefaults";
import { randomTails } from "./randomTails";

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
  layout: SpacedLayout,
  defaults: LayoutDefaults,
  interior: ReadonlyArray<number>,
  tailWeights: ReadonlyArray<number>,
  ruler: RulerSpan | undefined,
): LayoutPlan {
  const end = [endPinWidthOf(layout, defaults)];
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
): LayoutPlan {
  const interior = Array.from({ length: interiorCount(weights.length, defaults) }, () =>
    pinWidthOf(layout, defaults),
  );
  return spacedPlan(
    layout,
    defaults,
    interior,
    withHalfTailWeights(weights, defaults.halfTails),
    undefined,
  );
}

/**
 * The pins and tail weights a layout asks for, with `defaults` filling in what it leaves out. At
 * each edge the defaults name, a half tail takes the end pin's place, and the pin beside it slopes
 * on both sides like the interior pins. A random layout's {@link randomTails} are fitted to a
 * diagonal ruler's marks where they can be; where its tails don't fit at all, or on a joint with
 * plain miters, it is laid out like an even layout with pins the middle of its range.
 */
export function planLayout(layout: Layout, defaults: LayoutDefaults): LayoutPlan {
  switch (layout.type) {
    case "even":
      return uniform(layout, defaults, equal(spacedTailCount(layout, defaults)));
    case "graduated": {
      const tails = spacedTailCount(layout, defaults);
      const ratio = layout.ratio ?? CONFIG.graduatedRatio;
      const step = Math.min(ratio, 1 / ratio);
      const weights = Array.from(
        { length: tails },
        (_, index) => step ** (ratio < 1 ? tails - 1 - index : index),
      );
      return uniform(layout, defaults, weights);
    }
    case "random": {
      const random = randomTails(layout, defaults);
      return random === undefined
        ? uniform(layout, defaults, equal(spacedTailCount(layout, defaults)))
        : spacedPlan(layout, defaults, random.pins, random.tails, random.ruler);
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
