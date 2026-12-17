import { CONFIG } from "../config";
import type { Point2 } from "../geometry/point";
import type { Span } from "../geometry/point";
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
 * sizes crowded at the ends of the board, set off to the side on leaders.
 */
export interface Chain {
  readonly dimensions: ReadonlyArray<Dimension>;
  readonly labels: ReadonlyArray<Note>;
  readonly leaders: ReadonlyArray<Leader>;
}

/** Where a chain across the width meets the pins and tails, in the values of its edges. */
export interface ChainPieces {
  /** Where the pins and tails run, between any miters. */
  readonly span: Span;
  /** The inner edges of the bottom end pin and of the top one. */
  readonly inner: Span;
}

/**
 * A chain of dimensions: the edges in order, where each edge's point is, the offset of the first
 * column and of the second beyond it, and how the length from each edge to the next is written.
 * With `pieces`, a size several pins or tails share is written once, followed by `TYPICAL`, and
 * left off the rest, while each miter's is written. Each end of the board, out to the end pin's
 * inner edge, is then an end run: when a size there that moves out is taller than its segment,
 * every size of the run that moves out is set off on a leader past the end pin, stacked in order,
 * with each next size moved out beside the chain that the stack would crowd.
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
const PAD_RATIO = CONFIG.figure.padRatio;

/** How wide a line of text runs at a font size, both in millimeters. */
export function textWidth(text: string, fontSize: number): number {
  return fontSize * text.length * SIZES.glyphWidth;
}

interface Segment {
  readonly start: Point2;
  readonly end: Point2;
  readonly middle: number;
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

interface Placed extends Labeled {
  readonly inline: boolean;
}

interface EndRun {
  /** The run's segments, from the board's edge in. */
  readonly members: ReadonlyArray<Placed>;
  /** The segments past the run, from it in, up to the other end's run. */
  readonly beyond: ReadonlyArray<Placed>;
  readonly inward: 1 | -1;
  /** The end pin's inner edge, and where it is along the chain. */
  readonly inner: Point2;
  readonly at: number;
}

function leaderOf(
  segment: Segment,
  offset: number,
  text: string,
  fontSize: number,
  { inward, inner: edge }: EndRun,
  stacked: number,
): Leader {
  const side = sideOf(segment, offset);
  const line = along(side.middle, side.out, Math.abs(offset));
  const shoulder = along(line, side.out, fontSize * SIZES.leaderRun);
  const inner = along(
    edge,
    side.along,
    inward * fontSize * (SIZES.leaderRise + stacked * SIZES.leaderStep),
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
  pieces: ChainPieces | undefined,
  fontSize: number,
): ReadonlyArray<Labeled> {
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
      const middle = (low + high) / 2;
      segments.push({ start, end, middle, length: high - low, size: format(low, high) });
    }
    low = high;
  }
  return segments;
}

function runOf(
  members: ReadonlyArray<Placed>,
  beyond: ReadonlyArray<Placed>,
  inward: 1 | -1,
): ReadonlyArray<EndRun> {
  const innermost = members.at(-1);
  if (innermost === undefined) {
    return [];
  }
  const { start, end, middle, length } = innermost.segment;
  return [
    {
      members,
      beyond,
      inward,
      inner: inward > 0 ? end : start,
      at: middle + (inward * length) / 2,
    },
  ];
}

function endRuns(
  placed: ReadonlyArray<Placed>,
  pieces: ChainPieces | undefined,
): ReadonlyArray<EndRun> {
  if (pieces === undefined) {
    return [];
  }
  const [bottom, top] = pieces.inner;
  const below = placed.filter(({ segment }) => segment.middle < bottom);
  const above = placed.slice(below.length).filter(({ segment }) => segment.middle > top);
  const between = placed.slice(below.length, placed.length - above.length);
  return [...runOf(below, between, 1), ...runOf([...above].reverse(), [...between].reverse(), -1)];
}

function isMoved({ inline, label }: Placed): boolean {
  return !inline && label !== "";
}

function stackOf(run: EndRun, fontSize: number): ReadonlyArray<Placed> {
  const stack = run.members.filter(isMoved);
  if (!stack.some(({ segment }) => segment.length < fontSize)) {
    return [];
  }
  for (const next of run.beyond.filter(isMoved)) {
    const last =
      run.at + run.inward * fontSize * (SIZES.leaderRise + (stack.length - 1) * SIZES.leaderStep);
    if (run.inward * (next.segment.middle - last) >= fontSize * SIZES.leaderStep) {
      break;
    }
    stack.push(next);
  }
  return stack;
}

function leadersOf(
  placed: ReadonlyArray<Placed>,
  pieces: ChainPieces | undefined,
  offset: number,
  fontSize: number,
): ReadonlyMap<Placed, Leader> {
  const led = new Map<Placed, Leader>();
  for (const run of endRuns(placed, pieces)) {
    stackOf(run, fontSize).forEach((member, stacked) => {
      led.set(member, leaderOf(member.segment, offset, member.label, fontSize, run, stacked));
    });
  }
  return led;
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
