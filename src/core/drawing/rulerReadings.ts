import { CONFIG } from "../config";
import type { Span } from "../geometry/point";
import type { Units } from "../units/length";
import { roundedUp } from "../units/length";
import { roundHalfEven } from "../units/roundHalfEven";

/** A place across the board and what a ruler laid across it reads there. */
export interface Reading {
  /** Where it is across the board, from the bottom edge. */
  readonly at: number;
  /** What the ruler reads there, to the nearest `CONFIG.ruler.readingStep`. */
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

/**
 * A ruler laid diagonally across the tail board, its 0 on the bottom edge and its span on the top
 * edge, and what it reads at each tail.
 */
export interface RulerReadings {
  /** The length of ruler laid across the board, from edge to edge. */
  readonly span: number;
  /** Each tail, bottom to top, any half tails included. */
  readonly tails: ReadonlyArray<TailReadings>;
  /**
   * The most a center marked at a rounded reading can land off on the board, rounded up to a size
   * shown (1⁄64″ or 0.1 mm); 0 when every reading is exact.
   */
  readonly offBy: number;
}

function shortest(width: number, grid: number): number {
  return Math.max(width, Math.ceil(width / grid - CONFIG.sameLength) * grid);
}

function evenShares(width: number, centers: ReadonlyArray<number>): boolean {
  const share = width / centers.length;
  return centers.every(
    (center, index) => Math.abs(center - (index + 0.5) * share) <= CONFIG.sameLength,
  );
}

/**
 * The span of ruler to lay across a board `width` wide: the shortest length at least the width
 * and at most `CONFIG.ruler.longest` times it. When the tails' centers divide the board into even
 * shares, each tail gets a whole number of units (inches or centimeters), so each center lands on
 * a half unit, or failing that, a whole number of half units; otherwise the span is a whole number
 * of units, failing that of half units, failing that of reading steps.
 */
export function rulerSpan(width: number, centers: ReadonlyArray<number>, units: Units): number {
  const unit = CONFIG.ruler.unit[units];
  const count = centers.length;
  const shares = evenShares(width, centers) ? [count * unit, (count * unit) / 2] : [];
  const grids = [...shares, unit, unit / 2, CONFIG.ruler.readingStep[units]];
  return grids
    .map((grid) => shortest(width, grid))
    .reduceRight((chosen, span) => (span <= CONFIG.ruler.longest * width ? span : chosen), width);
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
  const span = rulerSpan(
    width,
    centered.map(({ at }) => at),
    units,
  );
  const step = CONFIG.ruler.readingStep[units];
  const scale = span / width;
  const nearest = (length: number): number => roundHalfEven(length / step) * step;
  const readings = centered.map(({ sides, at }): TailReadings => ({
    sides,
    center: { at, reading: nearest(at * scale) },
    toSide: nearest((sides[1] - sides[0]) / 2),
  }));
  const worst = Math.max(
    ...readings.map(({ center }) => Math.abs(center.reading / scale - center.at)),
  );
  return {
    span,
    tails: readings,
    offBy: worst > CONFIG.sameLength ? roundedUp(worst, units) : 0,
  };
}
