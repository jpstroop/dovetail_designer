import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import { along } from "../geometry/vector";
import type { FittedJoint } from "../joint/fitJoint";
import { edgesAt } from "../layout/pinLayout";
import type { Units } from "../units/length";
import { formatLength } from "../units/length";
import { roundedNearest } from "../units/length";
import { formatSlope } from "../units/slope";
import { slopeDegrees } from "../units/slope";
import type { Ordinate } from "./ordinates";
import type { Run } from "./ordinates";
import type { OrdinateSpec } from "./ordinates";
import { ordinates } from "./ordinates";
import type { Anchor } from "./note";
import type { Note } from "./note";
import { usualReach } from "./layoutView";
import { viewPlacement } from "./viewPlacement";

/**
 * A labeled measurement between two points of the layout drawing. The drawing's u axis runs
 * across the pin board's thickness, with the pin board's outside face at u = 0 and the tail board
 * to the left; v runs up the width.
 */
export interface Dimension {
  readonly start: Point2;
  readonly end: Point2;
  /**
   * Distance from the measured points to the dimension line; positive is to the right looking
   * from start to end.
   */
  readonly offset: number;
  /** Text on the dimension line; empty when the label sits beside it as a note. */
  readonly label: string;
}

/** Every dimension, note and running distance of a joint's layout drawing. */
export interface DimensionPlan {
  /** Text height, in millimeters. */
  readonly fontSize: number;
  /** The dimensions, drawn when the drawing is marked with them. */
  readonly dimensions: ReadonlyArray<Dimension>;
  /** Notes giving what the dimensions don't, such as the slope, laps and chamfer. */
  readonly notes: ReadonlyArray<Note>;
  /** Where the lines of the key to the drawing's fills go, shown with any marking. */
  readonly key: KeyPlace;
  /** The running distances, drawn instead of the dimensions. */
  readonly ordinates: ReadonlyArray<Ordinate>;
  /** The runs of arrows leading down each column of running distances. */
  readonly runs: ReadonlyArray<Run>;
}

/**
 * Where the key's lines go: the first at `at`, or `notes` lines lower when the notes show, so the
 * key sits right under whatever notes are shown, and each next line `step` lower.
 */
export interface KeyPlace {
  readonly at: Point2;
  readonly notes: number;
  readonly step: number;
}

const SIZES = CONFIG.dimensions;

/** Where line `line` of the notes and key goes, counting from 0 at the key's first place. */
export function keyLineAt({ at, step }: KeyPlace, line: number): Point2 {
  return [at[0], at[1] - line * step];
}

/** A chain of dimensions and the labels moved out beside the ones too short to hold them. */
export interface Chain {
  readonly dimensions: ReadonlyArray<Dimension>;
  readonly labels: ReadonlyArray<Note>;
}

function edgesOf(values: ReadonlyArray<number>, units: Units): ReadonlyArray<number> {
  const edges: Array<number> = [];
  for (const value of [...values].sort((a, b) => a - b)) {
    const last = edges.at(-1);
    if (last === undefined || roundedNearest(value - last, units) > 0) {
      edges.push(value);
    }
  }
  return edges;
}

/** The layout drawing's usual text height for a board `width` wide, as the screen shows it. */
export function usualFontSize(width: number): number {
  return width * SIZES.fontRatio;
}

/** How wide a line of text runs at a font size, both in millimeters. */
export function textWidth(text: string, fontSize: number): number {
  return fontSize * text.length * SIZES.glyphWidth;
}

function outsideLabel(
  start: Point2,
  end: Point2,
  offset: number,
  label: string,
  fontSize: number,
): Note {
  const alongU = end[0] - start[0];
  const alongV = end[1] - start[1];
  const length = Math.hypot(alongU, alongV);
  const side = Math.sign(offset);
  const outU = (side * alongV) / length;
  const outV = (-side * alongU) / length;
  const clear = Math.abs(offset) + fontSize * SIZES.outsideGap;
  const middle: Point2 = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  const position = along(middle, [outU, outV], clear);
  const anchor: Anchor = outU > 0 ? "start" : outU < 0 ? "end" : "middle";
  return { position, text: label, anchor };
}

/**
 * A chain of dimensions: the edges in order, where each edge's point is, the offset of the first
 * column and of the second beyond it, and how the length from each edge to the next is written.
 */
export interface ChainSpec {
  readonly edges: ReadonlyArray<number>;
  readonly place: (value: number) => Point2;
  readonly first: number;
  readonly step: number;
  readonly fontSize: number;
  readonly format: (low: number, high: number) => string;
}

/**
 * Plans a chain of dimensions between each edge and the next, each in the first column, or in the
 * second, unlabeled, with its label beside it when the label is too long for its length.
 */
export function chain({ edges, place, first, step, fontSize, format }: ChainSpec): Chain {
  const dimensions: Array<Dimension> = [];
  const labels: Array<Note> = [];
  let low: number | undefined;
  for (const high of edges) {
    if (low !== undefined) {
      const label = format(low, high);
      const start = place(low);
      const end = place(high);
      if (high - low >= textWidth(label, fontSize) + fontSize * SIZES.labelAllowance) {
        dimensions.push({ start, end, offset: first, label });
      } else {
        dimensions.push({ start, end, offset: first + step, label: "" });
        labels.push(outsideLabel(start, end, first + step, label, fontSize));
      }
    }
    low = high;
  }
  return { dimensions, labels };
}

/**
 * How far a chain whose first column sits one `spacing` out reaches: to that column, or with
 * labels moved beside it, past the second column and the widest of them.
 */
export function chainDepth(beside: ReadonlyArray<Note>, spacing: number, fontSize: number): number {
  if (beside.length === 0) {
    return spacing;
  }
  const widest = Math.max(...beside.map((note) => textWidth(note.text, fontSize)));
  return 2 * spacing + fontSize * SIZES.outsideGap + widest;
}

function noteLines(
  { units, slope }: SettledDesign,
  { frame, chamfer }: FittedJoint,
): ReadonlyArray<string> {
  return [
    `slope ${formatSlope(slope)} (${slopeDegrees(slope).toFixed(1)}°)`,
    ...(frame.tailLap > 0
      ? [`both boards lapped ${formatLength(frame.tailLap, units)} and mitered 45°`]
      : []),
    ...(chamfer > 0 ? [`proud ends chamfered ${formatLength(chamfer, units)}`] : []),
    ...(units === "in" ? ["~ marks sizes rounded to the nearest 1⁄64″"] : []),
  ];
}

type ColumnPlace = Pick<OrdinateSpec, "edges" | "corner" | "beyond">;

function distanceColumns(
  column: Pick<OrdinateSpec, "spacing" | "fontSize" | "top" | "units">,
  left: ColumnPlace,
  right: ColumnPlace,
): Pick<DimensionPlan, "ordinates" | "runs"> {
  const columns = [
    ordinates({ ...column, ...left, side: -1 }),
    ordinates({ ...column, ...right, side: 1 }),
  ];
  return {
    ordinates: columns.flatMap((item) => item.ordinates),
    runs: columns.map((item) => item.run),
  };
}

function pinEndShift(design: SettledDesign, fontSize: number): number {
  return viewPlacement(design, usualReach(design, fontSize).right, fontSize)?.shift ?? 0;
}

/**
 * Plans the dimensions and notes of a fitted joint's layout drawing, in text `fontSize` high.
 * Chains run along the baseline and along the end (the pins' narrow faces and the tails' wide
 * ends), giving every pin, tail and miter width, with edges closer than the smallest size shown
 * (1⁄64″ or 0.1 mm) taken as one, so a pin that comes to a point or nearly does has no width at its
 * end; a label too long for its segment moves out to a second column, beside an unlabeled
 * dimension. The overall width runs beyond the end chain; the tail length, any lap and any proud
 * run along the top, and notes give the slope, any laps on both boards and any chamfer. When the
 * drawing shows the pin board's end beside the face, the end chain and the overall width go beside
 * the pin board's end, where the pins are marked. The end views repeat no size the face gives, so
 * they have no dimensions.
 *
 * Drawn instead of the dimensions, running distances give every inner edge's distance from the
 * top edge, at the baseline on the left and at the end on the right, each with an extension line
 * from its corner, spread apart with bent lines when crowded. Each column starts at 0 on the top
 * edge, and a run of arrows leads down it from one distance to the next.
 */
export function dimensionPlan(
  design: SettledDesign,
  fitted: FittedJoint,
  fontSize: number,
): DimensionPlan {
  const { units, width } = design;
  const { frame, layout } = fitted;
  const spacing = fontSize * SIZES.columnSpacing;
  const baseline = -design.pinBoard.thickness;
  const end = -frame.tailStart;
  const right = frame.proud;
  const shift = pinEndShift(design, fontSize);
  const endAt = end + shift;
  const rightAt = right + shift;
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
  const format = (low: number, high: number): string => formatLength(high - low, units);
  const baselineChain = chain({
    fontSize,
    format,
    edges: baselineEdges,
    place: (v) => [baseline, v],
    first: -spacing,
    step: -spacing,
  });
  const endChain = chain({
    fontSize,
    format,
    edges: endEdges,
    place: (v) => [endAt, v],
    first: right - end + spacing,
    step: spacing,
  });
  const topChain = chain({
    fontSize,
    format,
    edges: topEdges,
    place: (u) => [u, width],
    first: -spacing,
    step: -spacing,
  });
  const distances = distanceColumns(
    { fontSize, units, spacing, top: width },
    { edges: baselineEdges, corner: baseline, beyond: baseline },
    { edges: endEdges, corner: endAt, beyond: rightAt },
  );
  const overall: Dimension = {
    start: [rightAt, 0],
    end: [rightAt, width],
    offset: chainDepth(endChain.labels, spacing, fontSize) + spacing,
    label: formatLength(width, units),
  };
  const lines = noteLines(design, fitted);
  const key: KeyPlace = {
    at: [baseline, -spacing],
    notes: lines.length,
    step: fontSize * SIZES.noteSpacing,
  };
  const noteAt = (text: string, line: number): Note => ({
    position: keyLineAt(key, line),
    text,
    anchor: "middle",
  });
  const chains = [baselineChain, endChain, topChain];
  return {
    fontSize,
    dimensions: [...chains.flatMap((item) => item.dimensions), overall],
    notes: [...chains.flatMap((item) => item.labels), ...lines.map(noteAt)],
    key,
    ...distances,
  };
}
