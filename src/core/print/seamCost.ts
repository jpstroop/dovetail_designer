import { CONFIG } from "../config";
import type { Span } from "../geometry/point";

/** What pages cut along one axis should keep whole, each as its span along that axis. */
export interface CutGuide {
  readonly joint: Span;
  /** The joint with its dimensions. */
  readonly marked: Span;
  /** The tails in order, to cut between; empty along the axis they don't follow each other on. */
  readonly tails: ReadonlyArray<Span>;
  readonly views: ReadonlyArray<Span>;
  readonly texts: ReadonlyArray<Span>;
}

/**
 * What a seam, or several together, spoils. A part is cut when neither page at the seam holds it whole, and crossed when
 * the line the pages meet at runs through it.
 */
export interface SeamCost {
  readonly jointCut: number;
  readonly markedCut: number;
  readonly tailsCrossed: number;
  readonly jointCrossed: number;
  /** How far the seam is from the middle of the pin or tail it runs through, squared. */
  readonly offMiddle: number;
  readonly viewsCut: number;
  readonly textsCut: number;
  readonly markedCrossed: number;
  readonly viewsCrossed: number;
  readonly textsCrossed: number;
  /** How far back the seam is from where a full page would put it. */
  readonly back: number;
}

const { overlap: OVERLAP, seamClearance: CLEARANCE } = CONFIG.print;

const SLACK = 1 / CONFIG.numberParts;

const WORST_FIRST = [
  "jointCut",
  "markedCut",
  "tailsCrossed",
  "jointCrossed",
  "offMiddle",
  "viewsCut",
  "textsCut",
  "markedCrossed",
  "viewsCrossed",
  "textsCrossed",
  "back",
] as const satisfies ReadonlyArray<keyof SeamCost>;

/** Whether one cost is worse than another: by the joint first, and by everything else in turn. */
export function worse(a: SeamCost, b: SeamCost): boolean {
  const tier = WORST_FIRST.find((name) => Math.abs(a[name] - b[name]) > SLACK);
  return tier !== undefined && a[tier] > b[tier];
}

/** Two costs together. */
export function plus(a: SeamCost, b: SeamCost): SeamCost {
  return {
    jointCut: a.jointCut + b.jointCut,
    markedCut: a.markedCut + b.markedCut,
    jointCrossed: a.jointCrossed + b.jointCrossed,
    tailsCrossed: a.tailsCrossed + b.tailsCrossed,
    offMiddle: a.offMiddle + b.offMiddle,
    viewsCut: a.viewsCut + b.viewsCut,
    textsCut: a.textsCut + b.textsCut,
    markedCrossed: a.markedCrossed + b.markedCrossed,
    viewsCrossed: a.viewsCrossed + b.viewsCrossed,
    textsCrossed: a.textsCrossed + b.textsCrossed,
    back: a.back + b.back,
  };
}

function spoiled(spans: ReadonlyArray<Span>, seam: number, reach: number): number {
  return spans.filter(([low, high]) => low < seam - reach && high > seam + reach).length;
}

/**
 * The pins and tails across the joint in order, first to last: whatever is not a tail counts as a
 * pin. None along the axis the tails don't follow each other on.
 */
export function pinsAndTails([first, last]: Span, tails: ReadonlyArray<Span>): ReadonlyArray<Span> {
  const pieces: Array<Span> = [];
  let from = first;
  for (const [low, high] of tails) {
    pieces.push([from, low], [low, high]);
    from = high;
  }
  return tails.length === 0 ? [] : [...pieces, [from, last]];
}

function offMiddle(pieces: ReadonlyArray<Span>, seam: number): number {
  const piece = pieces.find(([low, high]) => low <= seam && seam <= high);
  return piece === undefined ? 0 : (seam - (piece[0] + piece[1]) / 2) ** 2;
}

/** The cost of a seam, given the pins and tails near it and how far back it is. */
export function costAt(
  { joint, marked, tails, views, texts }: CutGuide,
  pieces: ReadonlyArray<Span>,
  seam: number,
  back: number,
): SeamCost {
  const cut = OVERLAP / 2 + SLACK;
  const crossed = SLACK - CLEARANCE;
  return {
    jointCut: spoiled([joint], seam, cut),
    markedCut: spoiled([marked], seam, cut),
    jointCrossed: spoiled([joint], seam, crossed),
    tailsCrossed: spoiled(tails, seam, SLACK),
    offMiddle: offMiddle(pieces, seam),
    viewsCut: spoiled(views, seam, cut),
    textsCut: spoiled(texts, seam, cut),
    markedCrossed: spoiled([marked], seam, crossed),
    viewsCrossed: spoiled(views, seam, crossed),
    textsCrossed: spoiled(texts, seam, crossed),
    back,
  };
}
