import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import type { Span } from "../geometry/point";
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
import type { Note } from "./note";
import type { Dimension } from "./dimensionChain";
import type { Leader } from "./chainLeaders";
import type { ChainSpec } from "./dimensionChain";
import { chain } from "./dimensionChain";
import { chainDepth } from "./dimensionChain";
import { labelCorners } from "./marks";
import { noteLabel } from "./marks";
import { pinEndShift } from "./viewPlacement";
import { titleClear } from "./viewPlacement";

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
  /** The sizes crowded at the ends of the board, set off to the side on leaders. */
  readonly leaders: ReadonlyArray<Leader>;
  /**
   * How far right of the pin board's outside face, along u, the main view's marks count as
   * reaching, so any pin board's end view keeps its title clear of the sizes moved out above the
   * chain along the top.
   */
  readonly right: number;
  /**
   * How far right along u the end chain and the overall width reach, in whichever view they are
   * beside.
   */
  readonly marked: number;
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

type WidthChains = Readonly<Record<"baseline" | "end", Pick<ChainSpec, "edges" | "pieces">>>;

function widthChains({ units, width }: SettledDesign, { frame, layout }: FittedJoint): WidthChains {
  const outer = [0, frame.spanStart, frame.spanEnd, width];
  const span: Span = [frame.spanStart, frame.spanEnd];
  const across = (parts: ReadonlyArray<Span>): Pick<ChainSpec, "edges" | "pieces"> => ({
    edges: edgesOf([...outer, ...parts.flat()], units),
    pieces: {
      span,
      inner: [Math.min(...parts.map(([, high]) => high)), Math.max(...parts.map(([low]) => low))],
    },
  });
  return {
    baseline: across(layout.pins.map((pin): Span => [pin.low, pin.high])),
    end: across(layout.pins.map((pin) => edgesAt(pin, layout.inset))),
  };
}

function rightmost(notes: ReadonlyArray<Note>, fontSize: number): number {
  return Math.max(
    ...notes.flatMap((note) => labelCorners(noteLabel(note), fontSize).map(([u]) => u)),
  );
}

/**
 * Plans the dimensions and notes of a fitted joint's layout drawing, in text `fontSize` high.
 * Chains run along the baseline and along the end (the pins' narrow faces and the tails' wide
 * ends), giving every pin, tail and miter width, with edges closer than the smallest size shown
 * (1⁄64″ or 0.1 mm) taken as one, so a pin that comes to a point or nearly does has no width at its
 * end. Along the baseline and the end, a size several pins or tails share is written once, followed
 * by "typ.", on the first of them with room for it inline, or else on the middle one, and left off
 * the rest; each miter's size is written. A label too long for its segment moves out to a second
 * column, beside an unlabeled dimension. Where a size moved out at either end of the board, out to
 * the end pin, is taller than its segment, every size moved out there goes off to the side past the
 * end pin's inner edge on a leader, stacked in order with any next ones they would crowd, clear of
 * the overall width's extension lines. The overall width runs beyond the end chain, and the column
 * of end views clear of it; the tail length, any lap and any proud run along the top, each written,
 * the last one's size past the chain's end where it would run into the one before, and notes give
 * the slope, any laps on both boards and any chamfer. When the drawing shows the pin board's end
 * beside the face, the end chain and the overall width go beside the pin board's end, where the
 * pins are marked, moved right where the sizes along the top would run into its title. The end
 * views repeat no size the face gives, so they have no dimensions.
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
  const { frame } = fitted;
  const spacing = fontSize * SIZES.columnSpacing;
  const baseline = -design.pinBoard.thickness;
  const end = -frame.tailStart;
  const right = frame.proud;
  const widths = widthChains(design, fitted);
  const format = (low: number, high: number): string => formatLength(high - low, units);
  const topChain = chain({
    fontSize,
    format,
    edges: edgesOf([baseline, end, 0, right], units),
    place: (u) => [u, width],
    first: -spacing,
    step: -spacing,
    pieces: undefined,
  });
  const raised = topChain.labels.filter(({ position }) => position[1] > width + spacing);
  const clear = titleClear(design, rightmost(raised, fontSize), fontSize);
  const shift = pinEndShift(design, clear, fontSize);
  const endAt = end + shift;
  const rightAt = right + shift;
  const baselineChain = chain({
    ...widths.baseline,
    fontSize,
    format,
    place: (v) => [baseline, v],
    first: -spacing,
    step: -spacing,
  });
  const endChain = chain({
    ...widths.end,
    fontSize,
    format,
    place: (v) => [endAt, v],
    first: right - end + spacing,
    step: spacing,
  });
  const distances = distanceColumns(
    { fontSize, units, spacing, top: width },
    { edges: widths.baseline.edges, corner: baseline, beyond: baseline },
    { edges: widths.end.edges, corner: endAt, beyond: rightAt },
  );
  const overall: Dimension = {
    start: [rightAt, 0],
    end: [rightAt, width],
    offset: chainDepth(endChain, spacing, fontSize) + spacing,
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
    leaders: chains.flatMap((item) => item.leaders),
    right: clear,
    marked: rightAt + overall.offset + fontSize / 2,
    key,
    ...distances,
  };
}
