import { CONFIG } from "../config";
import type { Span } from "../geometry/point";
import type { SpanSet } from "../geometry/spanSet";
import { pick } from "../geometry/spanSet";
import { spanSet } from "../geometry/spanSet";
import { widened } from "../geometry/spanSet";
import { within } from "../geometry/spanSet";

/** One tail of a chain: how wide it may be at the baseline and where its center is read. */
export interface ChainTail {
  /** The narrowest and widest the tail may be at the baseline. */
  readonly widths: Span;
  /** How far the center read lies above the middle of the tail's baseline. */
  readonly shift: number;
}

/** Tails from `first` to `last`, bottom to top, with a pin between each two. */
export interface TailChain {
  readonly tails: ReadonlyArray<ChainTail>;
  /** Where the bottom tail starts at the baseline. */
  readonly first: number;
  /** Where the top tail ends at the baseline. */
  readonly last: number;
  /** The narrowest and widest each pin between two tails may be at the baseline. */
  readonly pins: Span;
}

/** Marks along a chain, at each whole number of `step`s less `offset`. */
export interface ChainMarks {
  readonly step: number;
  readonly offset: number;
}

interface Leg {
  readonly tail: ChainTail;
  /** How far the chain still runs above the tail's upper edge, at the least and at the most. */
  readonly rest: Span;
}

interface Reached {
  readonly tail: ChainTail;
  /** Where the tail's lower edge can be. */
  readonly lows: SpanSet;
  /** Where the upper edge of the tail below can be, with the rest of the chain still fitting. */
  readonly below: SpanSet;
}

/** The places of `marks` from `low` to `high`, lowest first. */
export function marksIn([low, high]: Span, { step, offset }: ChainMarks): ReadonlyArray<number> {
  const first = Math.ceil((low + offset) / step - CONFIG.fitSlack);
  const last = Math.floor((high + offset) / step + CONFIG.fitSlack);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => {
    return (first + index) * step - offset;
  });
}

function upperEdges(
  lows: SpanSet,
  tail: ChainTail,
  marks: ChainMarks | undefined,
  window: Span,
): SpanSet {
  if (marks === undefined) {
    return within(widened(lows, tail.widths), window);
  }
  const [least, most] = tail.widths;
  const [top, bottom] = [window[1] + CONFIG.fitSlack, window[0] - CONFIG.fitSlack];
  return within(
    spanSet(
      lows.flatMap(([from, to]) =>
        marksIn(
          [
            Math.max(from + least / 2, (from + bottom) / 2, bottom - most / 2) + tail.shift,
            Math.min(to + most / 2, (to + top) / 2, top - least / 2) + tail.shift,
          ],
          marks,
        ).flatMap((center) => {
          const middle = center - tail.shift;
          return within([[from, to]], [middle - most / 2, middle - least / 2]).map(
            ([low, high]): Span => [2 * middle - high, 2 * middle - low],
          );
        }),
      ),
    ),
    window,
  );
}

function legsOf({ tails, pins: [narrowest, widest] }: TailChain): ReadonlyArray<Leg> {
  const legs: Array<Leg> = [];
  for (const tail of [...tails].reverse()) {
    const above = legs.at(-1);
    const rest: Span =
      above === undefined
        ? [0, 0]
        : [
            above.rest[0] + narrowest + above.tail.widths[0],
            above.rest[1] + widest + above.tail.widths[1],
          ];
    legs.push({ tail, rest });
  }
  return legs.reverse();
}

function reach(
  chain: TailChain,
  marks: ChainMarks | undefined,
): ReadonlyArray<Reached> | undefined {
  const reached: Array<Reached> = [];
  let lows: SpanSet = [[chain.first, chain.first]];
  let below: SpanSet = [];
  for (const { tail, rest } of legsOf(chain)) {
    const highs = upperEdges(lows, tail, marks, [chain.last - rest[1], chain.last - rest[0]]);
    if (highs.length === 0 || highs.length > CONFIG.ruler.mostStretches) {
      return undefined;
    }
    reached.push({ tail, lows, below });
    below = highs;
    lows = widened(highs, chain.pins);
  }
  return reached;
}

function onMarks(lows: SpanSet, high: number, shift: number, marks: ChainMarks): SpanSet {
  return lows.flatMap(([from, to]) =>
    marksIn([(from + high) / 2 + shift, (to + high) / 2 + shift], marks).map((center): Span => {
      const low = 2 * (center - shift) - high;
      return [low, low];
    }),
  );
}

/**
 * Fits a chain's tails, each as wide as it may be and with a pin between each two as wide as the
 * chain allows, from its first edge to its last, with each tail's center read on one of `marks`
 * when they are given. Of all the ways that fit, it picks one by `next`, a source of chances from
 * 0 up to but not including 1: each tail's center and width, and each pin's width, from the top
 * down. Gives each tail's lower and upper edges at the baseline, bottom to top, or undefined when
 * no way fits, or when on the marks the places an edge can be scatter into more than
 * `CONFIG.ruler.mostStretches` stretches.
 */
export function fitChain(
  chain: TailChain,
  marks: ChainMarks | undefined,
  next: () => number,
): ReadonlyArray<Span> | undefined {
  const found = reach(chain, marks);
  if (found === undefined) {
    return undefined;
  }
  const [narrowest, widest] = chain.pins;
  const fitted: Array<Span> = [];
  let high = chain.last;
  for (const { tail, lows, below } of [...found].reverse()) {
    const window: Span = [high - tail.widths[1], high - tail.widths[0]];
    const options = within(lows, window);
    const low = pick(
      marks === undefined ? options : onMarks(options, high, tail.shift, marks),
      next(),
      window[0],
    );
    fitted.push([low, high]);
    const pin: Span = [low - widest, low - narrowest];
    high = pick(within(below, pin), next(), pin[0]);
  }
  return fitted.reverse();
}
