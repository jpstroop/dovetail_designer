import { CONFIG } from "../config";
import type { Units } from "../units/length";

/** A length of ruler to lay across the board and the marks its center readings round to. */
export interface RulerSpan {
  /** The length of ruler laid across the board, from edge to edge. */
  readonly span: number;
  /** The marks center readings round to: one of `CONFIG.ruler.marks` or the `readingStep`. */
  readonly step: number;
}

function shortestOn(width: number, grid: number): number {
  return Math.max(1, Math.ceil((CONFIG.ruler.shortest * width) / grid - CONFIG.sameLength)) * grid;
}

/**
 * The spans of ruler tried across a board `width` wide, shortest first: whole
 * `CONFIG.ruler.spanStep`s from `CONFIG.ruler.shortest` to `CONFIG.ruler.longest` times the width,
 * or for a board too narrow for any of them, only the shortest whole number of reading steps at
 * least `CONFIG.ruler.shortest` times its width.
 */
export function rulerSpans(width: number, units: Units): readonly [number, ...number[]] {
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
 * The first ruler span and marks at which `fits` finds what it looks for across a board `width`
 * wide, and what it found: trying each of `steps` in turn, coarsest first, and at each the spans
 * from the shortest of the {@link rulerSpans}. Only the `most` shortest spans are tried, all of them
 * unless it is given. Undefined when `fits` finds nothing.
 */
export function findRuler<T>(
  width: number,
  units: Units,
  steps: ReadonlyArray<number>,
  fits: (ruler: RulerSpan) => T | undefined,
  most = Number.POSITIVE_INFINITY,
): T | undefined {
  const tried = rulerSpans(width, units).slice(0, most);
  for (const step of steps) {
    for (const span of tried) {
      const found = fits({ span, step });
      if (found !== undefined) {
        return found;
      }
    }
  }
  return undefined;
}
