import { CONFIG } from "../config";
import type { Point2 } from "../geometry/point";
import { along } from "../geometry/vector";
import type { Anchor } from "./note";
import type { Note } from "./note";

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
  /** Text on the dimension line; empty when the label sits beside it as a note, or is left out. */
  readonly label: string;
}

/** A size set off to the side of its dimension, and the bent line joining the two. */
export interface Leader {
  /** From the middle of the dimension line, out past its extension lines, then to the note. */
  readonly line: ReadonlyArray<Point2>;
  readonly note: Note;
}

/**
 * A chain of dimensions, the labels moved out beside the ones too short to hold them, and the
 * sizes of end segments too short for their labels' height, set off to the side on leaders.
 */
export interface Chain {
  readonly dimensions: ReadonlyArray<Dimension>;
  readonly labels: ReadonlyArray<Note>;
  readonly leaders: ReadonlyArray<Leader>;
}

/**
 * A chain of dimensions: the edges in order, where each edge's point is, the offset of the first
 * column and of the second beyond it, and how the length from each edge to the next is written.
 * With `typical`, a size several segments share is written once, followed by `TYPICAL`, and left
 * off the rest. With `endLeaders`, the first and last segments, where the lines measuring past the
 * chain run on, set a size taller than they are off to the side on a leader.
 */
export interface ChainSpec {
  readonly edges: ReadonlyArray<number>;
  readonly place: (value: number) => Point2;
  readonly first: number;
  readonly step: number;
  readonly fontSize: number;
  readonly format: (low: number, high: number) => string;
  readonly typical: boolean;
  readonly endLeaders: boolean;
}

/** What follows a size written once for several equal ones. */
export const TYPICAL = "typ.";

const SIZES = CONFIG.dimensions;
const PAD_RATIO = CONFIG.figure.padRatio;

/** How wide a line of text runs at a font size, both in millimeters. */
export function textWidth(text: string, fontSize: number): number {
  return fontSize * text.length * SIZES.glyphWidth;
}

interface Segment {
  readonly start: Point2;
  readonly end: Point2;
  readonly length: number;
  readonly size: string;
}

interface Side {
  readonly along: Point2;
  readonly out: Point2;
  readonly middle: Point2;
  readonly anchor: Anchor;
}

function sideOf({ start, end, length }: Segment, offset: number): Side {
  const alongU = (end[0] - start[0]) / length;
  const alongV = (end[1] - start[1]) / length;
  const sign = Math.sign(offset);
  const out: Point2 = [sign * alongV, -sign * alongU];
  const anchor: Anchor = out[0] > 0 ? "start" : out[0] < 0 ? "end" : "middle";
  const middle: Point2 = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  return { along: [alongU, alongV], out, middle, anchor };
}

function outsideLabel(segment: Segment, offset: number, text: string, fontSize: number): Note {
  const { out, middle, anchor } = sideOf(segment, offset);
  const clear = Math.abs(offset) + fontSize * SIZES.outsideGap;
  return { position: along(middle, out, clear), text, anchor };
}

function leaderReach(fontSize: number): number {
  return fontSize * (SIZES.leaderRun + SIZES.leaderSlant + PAD_RATIO);
}

function leaderOf(
  segment: Segment,
  offset: number,
  text: string,
  fontSize: number,
  inward: 1 | -1,
): Leader {
  const side = sideOf(segment, offset);
  const line = along(side.middle, side.out, Math.abs(offset));
  const shoulder = along(line, side.out, fontSize * SIZES.leaderRun);
  const inner = along(
    inward > 0 ? segment.end : segment.start,
    side.along,
    inward * fontSize * SIZES.leaderRise,
  );
  const tip = along(
    inner,
    side.out,
    Math.abs(offset) + fontSize * (SIZES.leaderRun + SIZES.leaderSlant),
  );
  return {
    line: [line, shoulder, tip],
    note: { position: along(tip, side.out, fontSize * PAD_RATIO), text, anchor: side.anchor },
  };
}

interface Labeled {
  readonly segment: Segment;
  readonly label: string;
}

interface Member {
  readonly index: number;
  readonly length: number;
}

function fits(text: string, length: number, fontSize: number): boolean {
  return length >= textWidth(text, fontSize) + fontSize * SIZES.labelAllowance;
}

function shownSizes(
  segments: ReadonlyArray<Segment>,
  typical: boolean,
  fontSize: number,
): ReadonlyArray<Labeled> {
  if (!typical) {
    return segments.map((segment) => ({ segment, label: segment.size }));
  }
  const groups = new Map<string, ReadonlyArray<Member>>();
  segments.forEach(({ size, length }, index) => {
    groups.set(size, [...(groups.get(size) ?? []), { index, length }]);
  });
  const shown = new Map<number, string>();
  for (const [size, group] of groups) {
    if (group.length > 1) {
      const written = `${size} ${TYPICAL}`;
      const fitting = group.findIndex(({ length }) => fits(written, length, fontSize));
      const carrier = fitting >= 0 ? fitting : Math.floor(group.length / 2);
      group.forEach(({ index }, member) => shown.set(index, member === carrier ? written : ""));
    }
  }
  return segments.map((segment, index) => ({
    segment,
    label: shown.get(index) ?? segment.size,
  }));
}

function segmentsOf(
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
      segments.push({ start, end, length: high - low, size: format(low, high) });
    }
    low = high;
  }
  return segments;
}

/**
 * Plans a chain of dimensions between each edge and the next, each in the first column, or in the
 * second, unlabeled, with its label beside it or on a leader when the label is too long for its
 * length.
 */
export function chain(spec: ChainSpec): Chain {
  const { first, step, fontSize } = spec;
  const segments = segmentsOf(spec.edges, spec.place, spec.format);
  const labeled = shownSizes(segments, spec.typical, fontSize);
  const dimensions: Array<Dimension> = [];
  const labels: Array<Note> = [];
  const leaders: Array<Leader> = [];
  const last = segments.length - 1;
  labeled.forEach(({ segment, label }, index) => {
    const { start, end, length } = segment;
    if (fits(label === "" ? segment.size : label, length, fontSize)) {
      dimensions.push({ start, end, offset: first, label });
      return;
    }
    const offset = first + step;
    dimensions.push({ start, end, offset, label: "" });
    if (label === "") {
      return;
    }
    if (spec.endLeaders && length < fontSize && (index === 0 || index === last)) {
      leaders.push(leaderOf(segment, offset, label, fontSize, index === 0 ? 1 : -1));
    } else {
      labels.push(outsideLabel(segment, offset, label, fontSize));
    }
  });
  return { dimensions, labels, leaders };
}

function widest(notes: ReadonlyArray<Note>, fontSize: number): number {
  return Math.max(...notes.map((note) => textWidth(note.text, fontSize)));
}

/**
 * How far a chain whose first column sits one `spacing` out reaches: to that column, or with
 * labels moved beside it or set off on leaders, past the second column and the widest of them.
 */
export function chainDepth(
  { labels, leaders }: Pick<Chain, "labels" | "leaders">,
  spacing: number,
  fontSize: number,
): number {
  if (labels.length === 0 && leaders.length === 0) {
    return spacing;
  }
  return (
    2 * spacing +
    Math.max(
      fontSize * SIZES.outsideGap + widest(labels, fontSize),
      leaderReach(fontSize) +
        widest(
          leaders.map(({ note }) => note),
          fontSize,
        ),
    )
  );
}
