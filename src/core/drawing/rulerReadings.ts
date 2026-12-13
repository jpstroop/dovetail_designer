import { CONFIG } from "../config";
import type { Span } from "../geometry/point";
import type { RulerSpan } from "../ruler/rulerSpan";
import { findRuler } from "../ruler/rulerSpan";
import { rulerSpans } from "../ruler/rulerSpan";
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

/**
 * The span of ruler to lay across a board `width` wide for tails centered at `centers`, and the
 * marks to read them on, found by {@link findRuler}: the coarsest of `CONFIG.ruler.marks` at which
 * some span carries every rounded reading back within `CONFIG.ruler.tolerance` of its center, and
 * the shortest span that does. Failing that, the shortest span tried, read to the `readingStep`.
 */
export function rulerSpan(width: number, centers: ReadonlyArray<number>, units: Units): RulerSpan {
  const tolerance = CONFIG.ruler.tolerance[units] + CONFIG.sameLength;
  const carried = (ruler: RulerSpan): RulerSpan | undefined => {
    const scale = ruler.span / width;
    return centers.every(
      (at) => Math.abs(nearest(at * scale, ruler.step) / scale - at) <= tolerance,
    )
      ? ruler
      : undefined;
  };
  return (
    findRuler(width, units, CONFIG.ruler.marks[units], carried) ?? {
      span: rulerSpans(width, units)[0],
      step: CONFIG.ruler.readingStep[units],
    }
  );
}

/**
 * What a ruler laid diagonally across a board `width` wide reads at each tail's center, and how
 * far its sides are from it, given each tail's sides at the end of the tail board, bottom to top. A
 * reading carried square across from the ruler to the end lands at `reading × width ÷ span` from
 * the bottom edge. The ruler is the one the tails were fitted to, when given, or else the
 * {@link rulerSpan} for their centers.
 */
export function rulerReadings(
  width: number,
  tails: ReadonlyArray<Span>,
  units: Units,
  fitted: RulerSpan | undefined,
): RulerReadings {
  const centered = tails.map((sides) => ({ sides, at: (sides[0] + sides[1]) / 2 }));
  const { span, step } =
    fitted ??
    rulerSpan(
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
