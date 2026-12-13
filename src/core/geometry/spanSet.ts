import { CONFIG } from "../config";
import type { Span } from "./point";

/** A union of closed spans along a line, lowest first, each clear of the next. */
export type SpanSet = ReadonlyArray<Span>;

/** The union of `spans`, in any order. Spans that meet within `CONFIG.fitSlack` merge. */
export function spanSet(spans: ReadonlyArray<Span>): SpanSet {
  const merged: Array<Span> = [];
  for (const span of [...spans].sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last !== undefined && span[0] <= last[1] + CONFIG.fitSlack) {
      merged[merged.length - 1] = [last[0], Math.max(last[1], span[1])];
    } else {
      merged.push(span);
    }
  }
  return merged;
}

/** Every sum of a point of `set` and a point of `by`. */
export function widened(set: SpanSet, [low, high]: Span): SpanSet {
  return spanSet(set.map(([from, to]): Span => [from + low, to + high]));
}

/**
 * The points of `set` inside `window`. A span that misses the window by no more than
 * `CONFIG.fitSlack` meets it at the window's nearer end.
 */
export function within(set: SpanSet, [low, high]: Span): SpanSet {
  return set.flatMap(([from, to]): Array<Span> => {
    const start = Math.max(from, low);
    const end = Math.min(to, high);
    if (start <= end) {
      return [[start, end]];
    }
    const at = Math.min(Math.max(end, low), high);
    return start - end > CONFIG.fitSlack ? [] : [[at, at]];
  });
}

/**
 * A point of `set` picked by `chance`, from 0 up to but not including 1: evenly along its length,
 * or evenly among its points when it has no length; `otherwise` when the set is empty.
 */
export function pick(set: SpanSet, chance: number, otherwise: number): number {
  const length = set.reduce((total, [from, to]) => total + to - from, 0);
  const weigh = ([from, to]: Span): number => (length > 0 ? to - from : 1);
  let left = chance * (length > 0 ? length : set.length);
  let chosen = otherwise;
  for (const span of set) {
    if (left >= 0) {
      chosen = Math.min(span[0] + left, span[1]);
    }
    left -= weigh(span);
  }
  return chosen;
}
