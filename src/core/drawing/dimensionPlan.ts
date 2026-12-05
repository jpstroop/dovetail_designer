import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import type { FittedJoint } from "../joint/fitJoint";
import { edgesAt } from "../layout/pinLayout";
import type { Units } from "../units/length";
import { formatLength } from "../units/length";
import { roundedNearest } from "../units/length";
import { formatSlope } from "../units/slope";
import { slopeDegrees } from "../units/slope";

/**
 * A labeled measurement between two points of the layout drawing. The drawing's u axis runs
 * across the pin board's thickness, with the pin board's outside face at u = 0 and the tail board
 * to the left; v runs up the width.
 */
export interface Dimension {
  readonly start: Point2;
  readonly end: Point2;
  /** Distance from the measured points to the dimension line; positive is to the right looking from start to end. */
  readonly offset: number;
  /** Text on the dimension line; empty when the label sits beside it as a note. */
  readonly label: string;
}

/** Which part of a note's text is at its position. */
export type Anchor = "start" | "middle" | "end";

/** A line of text on the layout drawing; vertically, its position is the text's center. */
export interface Note {
  readonly position: Point2;
  readonly text: string;
  readonly anchor: Anchor;
}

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
 * Every dimension and note of a joint's layout drawing. Chains run along the baseline and along
 * the end (the pins' narrow faces and the tails' wide ends), giving every pin, tail and miter
 * width, with edges closer than the smallest size shown (1⁄64″ or 0.1 mm) taken as one, so a pin
 * that comes to a point or nearly does has no width at its end; a label too long for its segment moves out to a second column, beside an unlabeled
 * dimension. The overall width runs beyond the end chain; the tail length, any lap and any proud
 * run along the top, and notes give the slope, any laps on both boards and any chamfer. Drawn instead of the dimensions,
 * running distances give every inner edge's distance from the top edge, at the baseline on the
 * left and at the end on the right, each with an extension line from its corner, spread apart
 * with bent lines when crowded. Each column starts at 0 on the top edge, and a run of arrows leads
 * down it from one distance to the next.
 */
export interface DimensionPlan {
  /** Text height, in millimeters. */
  readonly fontSize: number;
  readonly dimensions: ReadonlyArray<Dimension>;
  readonly notes: ReadonlyArray<Note>;
  readonly ordinates: ReadonlyArray<Ordinate>;
  readonly runs: ReadonlyArray<Run>;
}

const SIZES = CONFIG.dimensions;

interface Chain {
  readonly dimensions: ReadonlyArray<Dimension>;
  readonly labels: ReadonlyArray<Note>;
}

function edgesOf(values: ReadonlyArray<number>, units: Units): ReadonlyArray<number> {
  const edges: Array<number> = [];
  for (const value of [...values].sort((a, b) => a - b)) {
    const last = edges.at(-1);
    if (last === undefined || roundedNearest(value - last, units) > 0) edges.push(value);
  }
  return edges;
}

function textWidth(text: string, fontSize: number): number {
  return fontSize * text.length * SIZES.glyphWidth;
}

function outsideLabel(start: Point2, end: Point2, offset: number, label: string, fontSize: number) {
  const alongU = end[0] - start[0];
  const alongV = end[1] - start[1];
  const length = Math.hypot(alongU, alongV);
  const side = Math.sign(offset);
  const outU = (side * alongV) / length;
  const outV = (-side * alongU) / length;
  const clear = Math.abs(offset) + fontSize * SIZES.outsideGap;
  const position: Point2 = [
    (start[0] + end[0]) / 2 + outU * clear,
    (start[1] + end[1]) / 2 + outV * clear,
  ];
  const anchor: Anchor = outU > 0 ? "start" : outU < 0 ? "end" : "middle";
  return { position, text: label, anchor };
}

function chain(
  edges: ReadonlyArray<number>,
  place: (value: number) => Point2,
  first: number,
  step: number,
  fontSize: number,
  units: Units,
): Chain {
  const dimensions: Array<Dimension> = [];
  const labels: Array<Note> = [];
  edges.reduce<number | undefined>((low, high) => {
    if (low === undefined) return high;
    const label = formatLength(high - low, units);
    const start = place(low);
    const end = place(high);
    if (high - low >= textWidth(label, fontSize) + fontSize * SIZES.labelAllowance) {
      dimensions.push({ start, end, offset: first, label });
    } else {
      dimensions.push({ start, end, offset: first + step, label: "" });
      labels.push(outsideLabel(start, end, first + step, label, fontSize));
    }
    return high;
  }, undefined);
  return { dimensions, labels };
}

function depth(beside: ReadonlyArray<Note>, spacing: number, fontSize: number): number {
  if (beside.length === 0) return spacing;
  const widest = Math.max(...beside.map((note) => textWidth(note.text, fontSize)));
  return 2 * spacing + fontSize * SIZES.outsideGap + widest;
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
      if (first - beforeLast >= gap - CONFIG.sameLength) break;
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

function ordinates(
  allEdges: ReadonlyArray<number>,
  corner: number,
  beyond: number,
  side: number,
  spacing: number,
  fontSize: number,
  top: number,
  units: Units,
): { readonly ordinates: ReadonlyArray<Ordinate>; readonly run: Run } {
  const stub = beyond + side * spacing * SIZES.run;
  const jog = stub + side * spacing * SIZES.jog;
  const end = jog + side * spacing * SIZES.stub;
  const text = end + side * fontSize * SIZES.textGap;
  const anchor: Anchor = side > 0 ? "start" : "end";
  const rail = jog + side * spacing * SIZES.stub * SIZES.runAt;
  const lift = fontSize * SIZES.topLift;
  const placed = spread(
    allEdges.slice(1),
    (edge) => (edge === top ? edge + lift : edge),
    fontSize * SIZES.ordinateGap,
  );
  const ordinates = placed.map(([edge, at]): Ordinate => ({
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
  return { ordinates, run };
}

/** Plans the dimensions and notes of a fitted joint's layout drawing. */
export function dimensionPlan(design: SettledDesign, fitted: FittedJoint): DimensionPlan {
  const { units, width, slope } = design;
  const { frame, layout, chamfer } = fitted;
  const fontSize = width * SIZES.fontRatio;
  const spacing = fontSize * SIZES.columnSpacing;
  const baseline = -design.pinBoard.thickness;
  const end = -frame.tailStart;
  const right = frame.tailProud;
  const outer = [0, frame.spanStart, frame.spanEnd, width];
  const baselineEdges = edgesOf(
    [...outer, ...layout.pins.flatMap((pin) => [pin.low, pin.high])],
    units,
  );
  const endEdges = edgesOf(
    [...outer, ...layout.pins.flatMap((pin) => edgesAt(pin, layout.inset))],
    units,
  );
  const topEdges = edgesOf([baseline, end, 0, right], units);
  const baselineChain = chain(
    baselineEdges,
    (v) => [baseline, v],
    -spacing,
    -spacing,
    fontSize,
    units,
  );
  const endChain = chain(
    endEdges,
    (v) => [end, v],
    right - end + spacing,
    spacing,
    fontSize,
    units,
  );
  const topChain = chain(topEdges, (u) => [u, width], -spacing, -spacing, fontSize, units);
  const left = ordinates(baselineEdges, baseline, baseline, -1, spacing, fontSize, width, units);
  const rightSide = ordinates(endEdges, end, right, 1, spacing, fontSize, width, units);
  const overall: Dimension = {
    start: [right, 0],
    end: [right, width],
    offset: depth(endChain.labels, spacing, fontSize) + spacing,
    label: formatLength(width, units),
  };
  const lines = [`slope ${formatSlope(slope)} (${slopeDegrees(slope).toFixed(1)}°)`];
  if (frame.tailLap > 0) {
    lines.push(`both boards lapped ${formatLength(frame.tailLap, units)} and mitered 45°`);
  }
  if (chamfer > 0) lines.push(`proud ends chamfered ${formatLength(chamfer, units)}`);
  if (units === "in") lines.push("~ marks sizes rounded to the nearest 1⁄64″");
  const notes = lines.map((text, index): Note => ({
    position: [baseline, -spacing - index * fontSize * SIZES.noteSpacing],
    text,
    anchor: "middle",
  }));
  const chains = [baselineChain, endChain, topChain];
  return {
    fontSize,
    dimensions: [...chains.flatMap((item) => item.dimensions), overall],
    notes: [...chains.flatMap((item) => item.labels), ...notes],
    ordinates: [...left.ordinates, ...rightSide.ordinates],
    runs: [left.run, rightSide.run],
  };
}
