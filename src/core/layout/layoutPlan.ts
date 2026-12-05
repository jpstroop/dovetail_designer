import { CONFIG } from "../config";
import type { HalfTails } from "../joint/halfTails";
import type { MiterEdges } from "../joint/halfTails";
import { halfTailCount } from "../joint/halfTails";
import type { Layout } from "./layout";
import type { LayoutDefaults } from "./layoutDefaults";
import type { SpacedLayout } from "./layout";
import { endPinWidthOf } from "./layoutDefaults";
import { minGapOf } from "./layoutDefaults";
import { pinRange } from "./layoutDefaults";
import { pinWidthOf } from "./layoutDefaults";
import { tailCount } from "./layoutDefaults";
import { seededRandom } from "./seededRandom";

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
  /** The smallest gap each pin leaves between the tails at the end of the tail board. */
  readonly minGap: number;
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

function spaced(
  layout: SpacedLayout,
  defaults: LayoutDefaults,
  interior: ReadonlyArray<number>,
  weights: ReadonlyArray<number>,
): LayoutPlan {
  const end = [endPinWidthOf(layout, defaults)];
  const ends = defaults.halfTails;
  return {
    pinWidths: [...(ends.bottom ? [] : end), ...interior, ...(ends.top ? [] : end)],
    tailWeights: withHalfTailWeights(weights, ends),
    halfTails: ends,
    miterEdges: defaults.miterEdges,
    minGap: minGapOf(layout.type, defaults.endMiter),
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
  return spaced(layout, defaults, interior, weights);
}

/**
 * The pins and tail weights a layout asks for, with `defaults` filling in what it leaves out. At
 * each edge the defaults name, a half tail takes the end pin's place, and the pin beside it slopes
 * on both sides like the interior pins.
 */
export function planLayout(layout: Layout, defaults: LayoutDefaults): LayoutPlan {
  switch (layout.type) {
    case "even":
    case "london":
      return uniform(layout, defaults, equal(tailCount(layout, defaults)));
    case "graduated": {
      const tails = tailCount(layout, defaults);
      const ratio = layout.ratio ?? CONFIG.graduatedRatio;
      const weights = Array.from({ length: tails }, (_, index) => ratio ** (tails - 1 - index));
      return uniform(layout, defaults, weights);
    }
    case "random": {
      const tails = tailCount(layout, defaults);
      const { low, high } = pinRange(layout, defaults);
      const variation = layout.variation ?? CONFIG.randomVariation;
      const next = seededRandom(layout.seed ?? CONFIG.randomSeed);
      const interior = Array.from(
        { length: interiorCount(tails, defaults) },
        () => low + (high - low) * next(),
      );
      const weights = Array.from({ length: tails }, () => 1 - variation + 2 * variation * next());
      return spaced(layout, defaults, interior, weights);
    }
    case "custom":
      return {
        pinWidths: layout.pinWidths,
        tailWeights:
          layout.tailWeights ?? customTailWeights(layout.pinWidths.length, defaults.halfTails),
        halfTails: defaults.halfTails,
        miterEdges: defaults.miterEdges,
        minGap: minGapOf(layout.type, defaults.endMiter),
      };
  }
}
