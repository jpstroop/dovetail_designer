import { CONFIG } from "../config";
import type { Span } from "../geometry/point";
import type { Units } from "../units/length";
import { roundedUp } from "../units/length";
import { roundHalfEven } from "../units/roundHalfEven";

/** A place across the board and what a ruler laid across it reads there. */
export interface Reading {
  /** Where it is across the board, from the bottom edge. */
  readonly at: number;
  /** What the ruler reads there, to the nearest of the span's marks. */
  readonly reading: number;
}

/**
 * One tail at the end of the tail board: its sides, the ruler's reading at its center, and the
 * distance from its center out to either side, to the nearest `CONFIG.ruler.readingStep`.
 */
export interface TailReadings {
  readonly sides: Span;
  readonly center: Reading;
  readonly toSide: number;
}

/** A length of ruler to lay across the board and the marks its center readings round to. */
export interface RulerSpan {
  /** The length of ruler laid across the board, from edge to edge. */
  readonly span: number;
  /** The marks center readings round to: one of `CONFIG.ruler.marks` or the `readingStep`. */
  readonly step: number;
}

/**
 * A ruler laid diagonally across the tail board, its 0 on the bottom edge and its span on the top
 * edge, and what it reads at each tail.
 */
export interface RulerReadings extends RulerSpan {
  /** Each tail, bottom to top, any half tails included. */
  readonly tails: ReadonlyArray<TailReadings>;
  /**
   * The most a center marked at a rounded reading can land off on the board, rounded up to a size
   * shown (1⁄64″ or 0.1 mm); 0 when every reading is exact.
   */
  readonly offBy: number;
}

function nearest(length: number, step: number): number {
  return roundHalfEven(length / step) * step;
}

function shortestOn(width: number, grid: number): number {
  return Math.max(1, Math.ceil((CONFIG.ruler.shortest * width) / grid - CONFIG.sameLength)) * grid;
}

function spans(width: number, units: Units): readonly [number, ...number[]] {
  const grid = CONFIG.ruler.spanStep[units];
  const longest = CONFIG.ruler.longest * width + CONFIG.sameLength;
  const first = shortestOn(width, grid);
  if (first > longest) {
    return [shortestOn(width, CONFIG.ruler.readingStep[units])];
  }
  const start = Math.round(first / grid);
  return [
    first,
    ...Array.from(
      { length: Math.floor(longest / grid) - start },
      (_, index) => (start + index + 1) * grid,
    ),
  ];
}

/**
 * The span of ruler to lay across a board `width` wide for tails centered at `centers`, and the
 * marks to read them on. The spans tried run in whole `CONFIG.ruler.spanStep`s from
 * `CONFIG.ruler.shortest` to `CONFIG.ruler.longest` times the width. The marks are the coarsest of
 * `CONFIG.ruler.marks` at which some span carries every rounded reading back within
 * `CONFIG.ruler.tolerance` of its center, failing that the `readingStep`; the span is the shortest
 * that does. A board too narrow for any span tried takes the shortest whole number of reading
 * steps at least `CONFIG.ruler.shortest` times its width.
 */
export function rulerSpan(width: number, centers: ReadonlyArray<number>, units: Units): RulerSpan {
  const tried = spans(width, units);
  const tolerance = CONFIG.ruler.tolerance[units] + CONFIG.sameLength;
  for (const step of CONFIG.ruler.marks[units]) {
    const span = tried.find((length) => {
      const scale = length / width;
      return centers.every((at) => Math.abs(nearest(at * scale, step) / scale - at) <= tolerance);
    });
    if (span !== undefined) {
      return { span, step };
    }
  }
  return { span: tried[0], step: CONFIG.ruler.readingStep[units] };
}

/**
 * What a ruler laid diagonally across a board `width` wide reads at each tail's center, and how
 * far its sides are from it, given each tail's sides at the end of the tail board, bottom to top. A
 * reading carried square across from the ruler to the end lands at `reading × width ÷ span` from
 * the bottom edge.
 */
export function rulerReadings(
  width: number,
  tails: ReadonlyArray<Span>,
  units: Units,
): RulerReadings {
  const centered = tails.map((sides) => ({ sides, at: (sides[0] + sides[1]) / 2 }));
  const { span, step } = rulerSpan(
    width,
    centered.map(({ at }) => at),
    units,
  );
  const scale = span / width;
  const readings = centered.map(({ sides, at }): TailReadings => ({
    sides,
    center: { at, reading: nearest(at * scale, step) },
    toSide: nearest((sides[1] - sides[0]) / 2, CONFIG.ruler.readingStep[units]),
  }));
  const worst = Math.max(
    ...readings.map(({ center }) => Math.abs(center.reading / scale - center.at)),
  );
  return {
    span,
    step,
    tails: readings,
    offBy: worst > CONFIG.sameLength ? roundedUp(worst, units) : 0,
  };
}
