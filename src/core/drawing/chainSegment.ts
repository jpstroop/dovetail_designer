import type { Point2 } from "../geometry/point";
import type { Span } from "../geometry/point";
import type { Anchor } from "./note";

/** Where a chain across the width meets the pins and tails, in the values of its edges. */
export interface ChainPieces {
  /** Where the pins and tails run, between any miters. */
  readonly span: Span;
  /** The inner edges of the bottom end pin and of the top one. */
  readonly inner: Span;
}

/** The length between one edge of a chain and the next, and its size as written. */
export interface Segment {
  readonly start: Point2;
  readonly end: Point2;
  /** The value halfway between the two edges. */
  readonly middle: number;
  readonly length: number;
  readonly size: string;
}

/**
 * A segment, the label it carries, empty when another segment's stands for it, and whether that
 * label, or the size when it has none, fits on its dimension line.
 */
export interface Placed {
  readonly segment: Segment;
  readonly label: string;
  readonly inline: boolean;
}

/** Which way a segment runs, which way its labels move out, from where, and how they anchor. */
export interface Side {
  readonly along: Point2;
  readonly out: Point2;
  readonly middle: Point2;
  readonly anchor: Anchor;
}

/** How a level note's text anchors to sit off its position in `direction`, by its sign across. */
export function anchorOf([across]: Point2): Anchor {
  return across > 0 ? "start" : across < 0 ? "end" : "middle";
}

/** The side a segment's labels move out to, its dimension line `offset` from it. */
export function sideOf({ start, end, length }: Segment, offset: number): Side {
  const alongU = (end[0] - start[0]) / length;
  const alongV = (end[1] - start[1]) / length;
  const sign = Math.sign(offset);
  const out: Point2 = [sign * alongV, -sign * alongU];
  const middle: Point2 = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  return { along: [alongU, alongV], out, middle, anchor: anchorOf(out) };
}

/** The segments between each of `edges` and the next, placed and written by `place` and `format`. */
export function segmentsOf(
  edges: ReadonlyArray<number>,
  place: (value: number) => Point2,
  format: (low: number, high: number) => string,
): ReadonlyArray<Segment> {
  const segments: Array<Segment> = [];
  let low: number | undefined;
  for (const high of edges) {
    if (low !== undefined) {
      const start = place(low);
      const end = place(high);
      const middle = (low + high) / 2;
      segments.push({ start, end, middle, length: high - low, size: format(low, high) });
    }
    low = high;
  }
  return segments;
}
