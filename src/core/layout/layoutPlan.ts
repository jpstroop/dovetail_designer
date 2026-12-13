import { CONFIG } from "../config";
import type { HalfTails } from "../joint/halfTails";
import type { MiterEdges } from "../joint/miterEdges";
import { halfTailCount } from "../joint/halfTails";
import type { Layout } from "./layout";
import type { LayoutDefaults } from "./layoutDefaults";
import type { SpacedLayout } from "./layout";
import { endPinWidthOf } from "./layoutDefaults";
import { pinRange } from "./layoutDefaults";
import { pinWidthOf } from "./layoutDefaults";
import { spacedTailCount } from "./layoutDefaults";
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
  weights: ReadonlyArray<number>,
): LayoutPlan {
  const end = [endPinWidthOf(layout, defaults)];
  const ends = defaults.halfTails;
  return {
    pinWidths: [...(ends.bottom ? [] : end), ...interior, ...(ends.top ? [] : end)],
    tailWeights: withHalfTailWeights(weights, ends),
    halfTails: ends,
    miterEdges: defaults.miterEdges,
  };
}

function sum(values: ReadonlyArray<number>): number {
  return values.reduce((total, value) => total + value, 0);
}

/**
 * The least weight that gives a half tail `share` of all the tails' weight, once the `raised`
 * lightest of `halves`, sorted lightest first, are raised to it and the rest weigh `rest` with the
 * other halves; undefined when no weight can.
 */
function halfTailLevel(
  halves: ReadonlyArray<number>,
  rest: number,
  share: number,
  raised: number,
): number | undefined {
  const left = 1 - raised * share;
  if (left <= 0) {
    return undefined;
  }
  const level = (share * (rest + sum(halves.slice(raised)))) / left;
  const next = halves[raised];
  return next === undefined || next >= level
    ? level
    : halfTailLevel(halves, rest, share, raised + 1);
}

/**
 * A plan with each half tail's weight raised as little as needed to make it at least
 * `CONFIG.halfTailMinWidth` wide when the tails share what the pins leave of `span`; as it is
 * when that room can't hold them.
 */
function roomyHalfTails(plan: LayoutPlan, span: number): LayoutPlan {
  const all = plan.tailWeights;
  const ends = plan.halfTails;
  const room = span - sum(plan.pinWidths);
  const last = all.length - 1;
  const half = (index: number): boolean =>
    (index === 0 && ends.bottom) || (index === last && ends.top);
  const halves = all.filter((_, index) => half(index)).sort((a, b) => a - b);
  const level =
    room > 0
      ? halfTailLevel(halves, sum(all) - sum(halves), CONFIG.halfTailMinWidth / room, 0)
      : undefined;
  return level === undefined
    ? plan
    : {
        ...plan,
        tailWeights: all.map((weight, index) => (half(index) ? Math.max(weight, level) : weight)),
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
  return spacedPlan(layout, defaults, interior, weights);
}

/**
 * The pins and tail weights a layout asks for, with `defaults` filling in what it leaves out. At
 * each edge the defaults name, a half tail takes the end pin's place, and the pin beside it slopes
 * on both sides like the interior pins. A random layout's pins are no narrower than the joint
 * allows, and its half tails, which follow the random tails beside them, are made wide enough to
 * cut where the span leaves room.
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
      const tails = spacedTailCount(layout, defaults);
      const { low, high } = pinRange(layout, defaults);
      const variation = layout.variation ?? CONFIG.randomVariation;
      const next = seededRandom(layout.seed ?? CONFIG.randomSeed);
      const interior = Array.from(
        { length: interiorCount(tails, defaults) },
        () => low + (high - low) * next(),
      );
      const weights = Array.from({ length: tails }, () => 1 - variation + 2 * variation * next());
      return roomyHalfTails(spacedPlan(layout, defaults, interior, weights), defaults.span);
    }
    case "custom":
      return {
        pinWidths: layout.pinWidths,
        tailWeights:
          layout.tailWeights ?? customTailWeights(layout.pinWidths.length, defaults.halfTails),
        halfTails: defaults.halfTails,
        miterEdges: defaults.miterEdges,
      };
  }
}
