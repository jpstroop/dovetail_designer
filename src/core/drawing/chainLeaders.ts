import { CONFIG } from "../config";
import type { Point2 } from "../geometry/point";
import { along } from "../geometry/vector";
import type { ChainPieces } from "./chainSegment";
import type { Placed } from "./chainSegment";
import type { Segment } from "./chainSegment";
import { sideOf } from "./chainSegment";
import type { Note } from "./note";

/** A size set off to the side of its dimension, and the bent line joining the two. */
export interface Leader {
  /** From the middle of the dimension line, out past its extension lines, then to the note. */
  readonly line: ReadonlyArray<Point2>;
  readonly note: Note;
}

const SIZES = CONFIG.dimensions;
const PAD_RATIO = CONFIG.figure.padRatio;

/** How far past its dimension line a leader's size starts, in text `fontSize` high. */
export function leaderReach(fontSize: number): number {
  return fontSize * (SIZES.leaderRun + SIZES.leaderSlant + PAD_RATIO);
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
  /** Halfway between the end pins' inner edges, along the chain. */
  readonly half: number;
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

function runOf(
  members: ReadonlyArray<Placed>,
  beyond: ReadonlyArray<Placed>,
  inward: 1 | -1,
  half: number,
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
      half,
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
  const half = (bottom + top) / 2;
  return [
    ...runOf(below, between, 1, half),
    ...runOf([...above].reverse(), [...between].reverse(), -1, half),
  ];
}

function isMoved({ inline, label }: Placed): boolean {
  return !inline && label !== "";
}

function crowdedThrough(run: EndRun, moved: ReadonlyArray<Placed>, fontSize: number): number {
  let through = run.members.some((member) => isMoved(member) && member.segment.length < fontSize)
    ? 0
    : -1;
  let before: Placed | undefined;
  for (const [index, next] of moved.entries()) {
    if (
      before !== undefined &&
      run.inward * (run.half - before.segment.middle) > 0 &&
      Math.abs(next.segment.middle - before.segment.middle) < fontSize * SIZES.crowdedSpacing
    ) {
      through = index;
    }
    before = next;
  }
  return through;
}

function stackOf(run: EndRun, fontSize: number): ReadonlyArray<Placed> {
  const moved = [...run.members, ...run.beyond].filter(isMoved);
  const through = crowdedThrough(run, moved, fontSize);
  if (through < 0) {
    return [];
  }
  const stack = moved.slice(0, Math.max(through + 1, run.members.filter(isMoved).length));
  for (const next of moved.slice(stack.length)) {
    const last =
      run.at + run.inward * fontSize * (SIZES.leaderRise + (stack.length - 1) * SIZES.leaderStep);
    if (run.inward * (next.segment.middle - last) >= fontSize * SIZES.leaderStep) {
      break;
    }
    stack.push(next);
  }
  return stack;
}

/**
 * The leaders of a chain's segments, in text `fontSize` high, by segment, with the second column
 * `offset` from the edges. Each end of the board, out to the end pin's inner edge, is an end run:
 * when a size there that moves out is taller than its segment, or two sizes next to each other that
 * move out, the first on that end's half of the board, sit closer than `CONFIG.dimensions`'
 * `crowdedSpacing` beside the chain and so print over each other, every size that moves out from
 * that end through the last such crowded size is set off on a leader past the end pin, stacked in
 * order, with each next size moved out beside the chain that the stack would crowd.
 */
export function leadersOf(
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
