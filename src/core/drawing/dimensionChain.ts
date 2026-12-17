import { CONFIG } from "../config";
import type { Point2 } from "../geometry/point";
import { along } from "../geometry/vector";
import type { Leader } from "./chainLeaders";
import { leaderReach } from "./chainLeaders";
import { leadersOf } from "./chainLeaders";
import type { ChainPieces } from "./chainSegment";
import type { Placed } from "./chainSegment";
import type { Segment } from "./chainSegment";
import { segmentsOf } from "./chainSegment";
import { sideOf } from "./chainSegment";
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

/**
 * A chain of dimensions, the labels moved out beside the ones too short to hold them, and the
 * sizes crowded at the ends of the board, set off to the side on leaders.
 */
export interface Chain {
  readonly dimensions: ReadonlyArray<Dimension>;
  readonly labels: ReadonlyArray<Note>;
  readonly leaders: ReadonlyArray<Leader>;
}

/**
 * A chain of dimensions: the edges in order, where each edge's point is, the offset of the first
 * column and of the second beyond it, and how the length from each edge to the next is written.
 * With `pieces`, a size several pins or tails share is written once, followed by `TYPICAL`, and
 * left off the rest, while each miter's is written, and sizes crowded at the ends of the board are
 * set off on leaders.
 */
export interface ChainSpec {
  readonly edges: ReadonlyArray<number>;
  readonly place: (value: number) => Point2;
  readonly first: number;
  readonly step: number;
  readonly fontSize: number;
  readonly format: (low: number, high: number) => string;
  readonly pieces: ChainPieces | undefined;
}

/** What follows a size written once for several equal ones. */
export const TYPICAL = "typ.";

const SIZES = CONFIG.dimensions;

/** How wide a line of text runs at a font size, both in millimeters. */
export function textWidth(text: string, fontSize: number): number {
  return fontSize * text.length * SIZES.glyphWidth;
}

function outsideLabel(segment: Segment, offset: number, text: string, fontSize: number): Note {
  const { out, middle, anchor } = sideOf(segment, offset);
  const clear = Math.abs(offset) + fontSize * SIZES.outsideGap;
  return { position: along(middle, out, clear), text, anchor };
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
  pieces: ChainPieces | undefined,
  fontSize: number,
): ReadonlyArray<Pick<Placed, "segment" | "label">> {
  if (pieces === undefined) {
    return segments.map((segment) => ({ segment, label: segment.size }));
  }
  const [low, high] = pieces.span;
  const groups = new Map<string, ReadonlyArray<Member>>();
  segments.forEach(({ size, length, middle }, index) => {
    if (middle > low && middle < high) {
      groups.set(size, [...(groups.get(size) ?? []), { index, length }]);
    }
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

/**
 * Plans a chain of dimensions between each edge and the next, each in the first column, or in the
 * second, unlabeled, with its label beside it or on a leader when the label is too long for its
 * length.
 */
export function chain(spec: ChainSpec): Chain {
  const { first, step, fontSize } = spec;
  const segments = segmentsOf(spec.edges, spec.place, spec.format);
  const placed = shownSizes(segments, spec.pieces, fontSize).map(({ segment, label }): Placed => ({
    segment,
    label,
    inline: fits(label === "" ? segment.size : label, segment.length, fontSize),
  }));
  const offset = first + step;
  const led = leadersOf(placed, spec.pieces, offset, fontSize);
  const dimensions: Array<Dimension> = [];
  const labels: Array<Note> = [];
  const leaders: Array<Leader> = [];
  for (const member of placed) {
    const { segment, label, inline } = member;
    const { start, end } = segment;
    if (inline) {
      dimensions.push({ start, end, offset: first, label });
      continue;
    }
    dimensions.push({ start, end, offset, label: "" });
    if (label === "") {
      continue;
    }
    const leader = led.get(member);
    if (leader === undefined) {
      labels.push(outsideLabel(segment, offset, label, fontSize));
    } else {
      leaders.push(leader);
    }
  }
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
