import { CONFIG } from "../config";
import type { RulerSpan } from "../drawing/rulerReadings";
import { findRuler } from "../drawing/rulerReadings";
import type { Span } from "../geometry/point";
import { halfTailCount } from "../joint/halfTails";
import type { RandomLayout } from "./layout";
import type { LayoutDefaults } from "./layoutDefaults";
import { endPinWidthOf } from "./layoutDefaults";
import { pinRange } from "./layoutDefaults";
import { spacedTailCount } from "./layoutDefaults";
import { seededRandom } from "./seededRandom";
import type { ChainMarks } from "./tailChain";
import { marksIn } from "./tailChain";
import type { ChainTail } from "./tailChain";
import type { TailChain } from "./tailChain";
import { fitChain } from "./tailChain";

/** A random layout's interior pins and tails, and the ruler their centers were fitted to. */
export interface RandomTails {
  /** Each interior pin's width at the baseline, bottom to top. */
  readonly pins: ReadonlyArray<number>;
  /** Each tail's width at the baseline, bottom to top, any half tails included. */
  readonly tails: ReadonlyArray<number>;
  /** The ruler every tail's center lands on a mark of, or undefined when none would do. */
  readonly ruler: RulerSpan | undefined;
}

interface Fitted {
  readonly ruler: RulerSpan | undefined;
  readonly edges: ReadonlyArray<Span> | undefined;
}

function baseWidth(room: number, tails: number, halves: number): number {
  const share = room / (tails + halves * CONFIG.halfTailShare);
  return share * CONFIG.halfTailShare >= CONFIG.halfTailMinWidth
    ? share
    : (room - halves * CONFIG.halfTailMinWidth) / tails;
}

function bandOf(base: number, variation: number): Span {
  return [base * (1 - variation), base * (1 + variation)];
}

function halfBandOf(base: number, variation: number): Span {
  const [least, most] = bandOf(base * CONFIG.halfTailShare, variation);
  return [Math.max(least, CONFIG.halfTailMinWidth), Math.max(most, CONFIG.halfTailMinWidth)];
}

interface BottomTail {
  readonly first: number;
  readonly shift: number;
  readonly half: boolean;
}

function sharesNear(base: number, bottom: BottomTail, marks: ChainMarks): ReadonlyArray<number> {
  const width = bottom.half ? Math.max(base * CONFIG.halfTailShare, CONFIG.halfTailMinWidth) : base;
  const center = bottom.first + width / 2 + bottom.shift;
  const near = marksIn([center - marks.step, center + marks.step], marks)
    .map((mark) => 2 * (mark - bottom.shift - bottom.first))
    .map((fitted) => (bottom.half ? fitted / CONFIG.halfTailShare : fitted))
    .filter((share) => share > 0)
    .sort((a, b) => Math.abs(a - base) - Math.abs(b - base));
  return [base, ...near];
}

/**
 * A random layout's interior pins and tails, fitted to a ruler laid diagonally across the board.
 * Each full tail is within the layout's variation of one width, the width the tails share when the
 * pins are all the middle of their range, or failing that, the narrowest. Each half tail is within
 * it of half that width, but never narrower than `CONFIG.halfTailMinWidth`. Pins are within their
 * range and the end pins are as the layout sets them. Of the spans of ruler {@link findRuler}
 * tries, read on `CONFIG.ruler.randomMarks` and at most `CONFIG.ruler.randomSpans` of them, the
 * shortest on whose marks every tail's center can
 * land at the end of the tail board is the one used; when the one width won't do there,
 * the widths that put the bottom tail's center on a mark nearby are tried. The layout's seed picks
 * which of the ways that fit is used. When no ruler will do, the tails are fitted without one.
 * Undefined when the tails don't fit at all, or for a joint with plain miters.
 */
export function randomTails(
  layout: RandomLayout,
  defaults: LayoutDefaults,
): RandomTails | undefined {
  const { halfTails: ends, span, width, spanStart, inset, units } = defaults;
  const count = spacedTailCount(layout, defaults);
  const halves = halfTailCount(ends);
  const { low, high } = pinRange(layout, defaults);
  const end = endPinWidthOf(layout, defaults);
  const bottom: BottomTail = {
    first: ends.bottom ? 0 : end,
    shift: ends.bottom ? inset / 2 : 0,
    half: ends.bottom,
  };
  const last = span - (ends.top ? 0 : end);
  const interior = count - 1 + halves;
  const base =
    defaults.miterEdges === undefined
      ? [(low + high) / 2, low]
          .map((pin) => baseWidth(last - bottom.first - interior * pin, count, halves))
          .find((share) => share > 0)
      : undefined;
  const variation = layout.variation ?? CONFIG.randomVariation;
  const chainOf = (share: number): TailChain => {
    const full: ChainTail = { widths: bandOf(share, variation), shift: 0 };
    const half = (shift: number): ChainTail => ({ widths: halfBandOf(share, variation), shift });
    return {
      tails: [
        ...(ends.bottom ? [half(bottom.shift)] : []),
        ...Array.from({ length: count }, () => full),
        ...(ends.top ? [half(-inset / 2)] : []),
      ],
      first: bottom.first,
      last,
      pins: [low, high],
    };
  };
  const next = seededRandom(layout.seed ?? CONFIG.randomSeed);
  const steps = [CONFIG.ruler.randomMarks[units]];
  const onRuler = (share: number): Fitted | undefined =>
    findRuler(
      width,
      units,
      steps,
      (ruler): Fitted | undefined => {
        const marks: ChainMarks = { step: (ruler.step * width) / ruler.span, offset: spanStart };
        for (const near of sharesNear(share, bottom, marks)) {
          const edges = fitChain(chainOf(near), marks, next);
          if (edges !== undefined) {
            return { ruler, edges };
          }
        }
        return undefined;
      },
      CONFIG.ruler.randomSpans,
    );
  const { ruler, edges }: Fitted =
    base === undefined
      ? { ruler: undefined, edges: undefined }
      : (onRuler(base) ?? { ruler: undefined, edges: fitChain(chainOf(base), undefined, next) });
  if (edges === undefined) {
    return undefined;
  }
  let previous = bottom.first;
  const gaps = edges.map(([lower, upper]) => {
    const gap = lower - previous;
    previous = upper;
    return gap;
  });
  return { pins: gaps.slice(1), tails: edges.map(([lower, upper]) => upper - lower), ruler };
}
