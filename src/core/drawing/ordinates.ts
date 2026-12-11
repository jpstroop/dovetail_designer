import { CONFIG } from "../config";
import type { Point2 } from "../geometry/point";
import type { Units } from "../units/length";
import { formatLength } from "../units/length";
import type { Anchor } from "./dimensionPlan";
import type { Note } from "./dimensionPlan";

const SIZES = CONFIG.dimensions;

/** A running distance from the board's top edge to the top edge itself or a corner of a tail. */
export interface Ordinate {
  /**
   * The extension line from the corner it measures straight out to the label; it bends beside the
   * board when crowded labels spread apart.
   */
  readonly leader: ReadonlyArray<Point2>;
  /** The label, at the leader's far end. */
  readonly note: Note;
}

/**
 * The line that leads down a column of running distances, from the top edge's label to the last,
 * with an arrowhead pointing down at each distance after the first.
 */
export interface Run {
  readonly line: readonly [Point2, Point2];
  /** The arrowheads' tips, each on its distance's extension line. */
  readonly arrows: ReadonlyArray<Point2>;
}

/**
 * Places labels wanted at the given heights, in order, at least `gap` apart: each crowded group is
 * centered on where its labels want to be. Returns each item with its height.
 */
export function spread<T>(
  items: ReadonlyArray<T>,
  wanted: (item: T) => number,
  gap: number,
): ReadonlyArray<readonly [T, number]> {
  const clusters: Array<{ readonly items: ReadonlyArray<T>; readonly total: number }> = [];
  for (const item of items) {
    let group: ReadonlyArray<T> = [item];
    let total = wanted(item);
    for (let before = clusters.at(-1); before !== undefined; before = clusters.at(-1)) {
      const beforeLast = before.total / before.items.length + ((before.items.length - 1) * gap) / 2;
      const first = total / group.length - ((group.length - 1) * gap) / 2;
      if (first - beforeLast >= gap - CONFIG.sameLength) {
        break;
      }
      clusters.pop();
      group = [...before.items, ...group];
      total += before.total;
    }
    clusters.push({ items: group, total });
  }
  return clusters.flatMap(({ items: group, total }) =>
    group.map((item, index): readonly [T, number] => [
      item,
      total / group.length + (index - (group.length - 1) / 2) * gap,
    ]),
  );
}

/** Which way a column of running distances reaches from the board: left (-1) or right (1). */
export type Side = -1 | 1;

/** One column of running distances and the run of arrows down it. */
export interface OrdinateColumn {
  readonly ordinates: ReadonlyArray<Ordinate>;
  readonly run: Run;
}

/** What a column of running distances measures and where it goes. */
export interface OrdinateSpec {
  /** The column's edges in order, along v; the first gets no distance of its own. */
  readonly edges: ReadonlyArray<number>;
  /** Where along u each distance is measured from. */
  readonly corner: number;
  /** Where along u the labels start beyond. */
  readonly beyond: number;
  readonly side: Side;
  /** The spacing of the dimension columns. */
  readonly spacing: number;
  readonly fontSize: number;
  /** The top edge, along v, the distances are measured from. */
  readonly top: number;
  readonly units: Units;
}

/**
 * The running distances of one column: each edge's distance from the top edge, measured from the
 * corner, with labels beyond `beyond` on its side, spread apart when crowded, and the run of
 * arrows down the column.
 */
export function ordinates({
  edges,
  corner,
  beyond,
  side,
  spacing,
  fontSize,
  top,
  units,
}: OrdinateSpec): OrdinateColumn {
  const stub = beyond + side * spacing * SIZES.run;
  const jog = stub + side * spacing * SIZES.jog;
  const end = jog + side * spacing * SIZES.stub;
  const text = end + side * fontSize * SIZES.textGap;
  const anchor: Anchor = side > 0 ? "start" : "end";
  const rail = jog + side * spacing * SIZES.stub * SIZES.runAt;
  const lift = fontSize * SIZES.topLift;
  const placed = spread(
    edges.slice(1),
    (edge) => (edge === top ? edge + lift : edge),
    fontSize * SIZES.ordinateGap,
  );
  const marks = placed.map(([edge, at]): Ordinate => ({
    leader: [
      [corner, edge],
      [stub, edge],
      [jog, at],
      [end, at],
    ],
    note: { position: [text, at], text: formatLength(top - edge, units), anchor },
  }));
  const heights = placed.map(([, at]) => at).reverse();
  const run: Run = {
    line: [
      [rail, Math.max(...heights)],
      [rail, Math.min(...heights)],
    ],
    arrows: heights.slice(1).map((at): Point2 => [rail, at]),
  };
  return { ordinates: marks, run };
}
