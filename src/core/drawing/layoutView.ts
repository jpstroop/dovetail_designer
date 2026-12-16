import { CONFIG } from "../config";
import { speciesColor } from "../boards/species";
import type { SettledDesign } from "../design/design";
import type { Span } from "../geometry/point";
import { rectangle } from "../geometry/point";
import type { JointFrame } from "../joint/jointFrame";
import type { JointSections } from "../joint/jointSections";
import type { Section } from "../joint/jointSections";
import type { Note } from "./note";
import type { Face } from "../geometry/face";
import type { ViewName } from "./viewPlacement";
import { extraViews } from "./extraViews";
import { faceOf } from "../geometry/face";
import { jointViewNames } from "./viewPlacement";
import { viewPlacement } from "./viewPlacement";

/**
 * The true-scale views of the pattern marked out, in the drawing's coordinates: u runs across the
 * pin board's thickness with its outside face at u = 0 and the tail board to the left, and v runs
 * up the width. The main view is the tail board's outside face for most joints. A secret mitered
 * joint shows on neither face, so its main view is the tail board's inside face, as marked after
 * rebating the ends, turned top for bottom. A joint that needs them has more views beside the
 * main one, each titled.
 */
export interface LayoutView {
  /**
   * The tail board's faces in every view: first its outline in the main view, running out around
   * each tail and back along the baseline between them, then any miters, and a secret mitered
   * joint's plain miters at the edges.
   */
  readonly tails: ReadonlyArray<Face>;
  /** The pin board's faces in the wood's color, in the views beside the main one. */
  readonly pins: ReadonlyArray<Face>;
  /**
   * The pin board as the main view shows it, to dot so that the tail board is the only wood: each
   * socket between the tails, or with a lap, one outline of the lap and the sockets interlocking
   * with the tails.
   */
  readonly dotted: ReadonlyArray<Face>;
  /** The lap's name, set along it across from the tail end nearest the middle of the width. */
  readonly lapNotes: ReadonlyArray<Note>;
  /** Edges hidden behind an end view's end, as open lines, to dash. */
  readonly hiddenLines: ReadonlyArray<Face>;
  /** Faces that slope, as the views show them, to hatch over their fill. */
  readonly hatched: ReadonlyArray<Face>;
  /** The views shown, the main one first. */
  readonly views: ReadonlyArray<ViewName>;
  /** Each view's title, when there is more than one view. */
  readonly titles: ReadonlyArray<Note>;
  /**
   * The joint in the main view: the width of the boards, from a little plain board before the
   * baseline to the outside of the corner or the proud ends.
   */
  readonly joint: Face;
  /**
   * Each tail's low and high side at its widest, along v, bottom to top, any half tails included.
   */
  readonly tailSpans: ReadonlyArray<Span>;
  /** Every corner of each view beside the main one, a list for each. */
  readonly besideCorners: ReadonlyArray<Face>;
  /** The key to the fills and lines shown: the dots, the hatching and dashes, each when drawn. */
  readonly keys: ReadonlyArray<string>;
  /** Whether the joint shows on neither face, so the main view is the tail board's inside face. */
  readonly hidden: boolean;
  readonly tailColor: string;
  readonly pinColor: string;
}

/**
 * How far the main view reaches along u: the left edge of the tail board's outline, where its
 * title starts, and the farthest its marks run right of the pin board's outside face, which the
 * pin board's end view stays clear of.
 */
export interface MainViewReach {
  readonly left: number;
  readonly right: number;
}

/**
 * The main view's reach without the ruler: the tail board shown `CONFIG.reachRatio` of the width
 * past the baseline, and no marks right of the pin board's outside face, since the end chain goes
 * beside any pin board's end.
 */
export function usualReach(design: SettledDesign): MainViewReach {
  return { left: -design.pinBoard.thickness - CONFIG.reachRatio * design.width, right: 0 };
}

function tailBoardOutline(
  design: SettledDesign,
  tails: ReadonlyArray<Section>,
  left: number,
): Face {
  const baseline = design.pinBoard.thickness;
  const width = design.width;
  return [
    [left, 0],
    [-baseline, 0],
    ...tails.flatMap(([low, high, end, start]) => faceOf([low, start, end, high])),
    [-baseline, width],
    [left, width],
  ];
}

function pinArea(
  [outsideLow, low, high, outsideHigh]: Section,
  pins: ReadonlyArray<Section>,
): Face {
  return faceOf([
    outsideLow,
    outsideHigh,
    high,
    ...[...pins]
      .reverse()
      .flatMap(([base, top, narrowTop, narrow]) => [narrowTop, top, base, narrow]),
    low,
  ]);
}

function lapNote(design: SettledDesign, lap: Section, tails: ReadonlyArray<Section>): Note {
  const middle = design.width / 2;
  const v = tails
    .map(([, , end, start]) => (end[1] + start[1]) / 2)
    .reduce(
      (best, at) => (Math.abs(at - middle) < Math.abs(best - middle) ? at : best),
      Number.POSITIVE_INFINITY,
    );
  return { position: [-lap[1][0] / 2, v], text: "Lap", anchor: "middle" };
}

/** The layout views of a fitted joint's outlines, the main view reaching as far as `reach`. */
export function layoutView(
  design: SettledDesign,
  frame: JointFrame,
  sections: JointSections,
  reach: MainViewReach,
): LayoutView {
  const baseline = design.pinBoard.thickness;
  const hidden = frame.tailLap > 0;
  const miters = sections.miters.map((miter) => rectangle([-baseline, 0], miter));
  const { lap } = sections;
  const placement = viewPlacement(design, reach.right);
  const extra =
    placement === undefined
      ? { tails: [], pins: [], hidden: [], hatched: [], titles: [], corners: [] }
      : extraViews(design, frame, sections, placement, reach.left);
  const dotted = lap === undefined ? sections.pins.map(faceOf) : [pinArea(lap, sections.pins)];
  return {
    tails: [
      tailBoardOutline(design, sections.tails, reach.left),
      ...miters,
      ...sections.plainMiters.map(faceOf),
      ...extra.tails,
    ],
    pins: extra.pins,
    dotted,
    lapNotes: lap === undefined ? [] : [lapNote(design, lap, sections.tails)],
    hiddenLines: extra.hidden,
    hatched: extra.hatched,
    views: jointViewNames(design.joint),
    titles: extra.titles,
    joint: rectangle(
      [Math.max(reach.left, -baseline - CONFIG.print.plainBoard), frame.proud],
      [0, design.width],
    ),
    tailSpans: sections.tails.map(([, , end, start]) => [start[1], end[1]]),
    besideCorners: extra.corners,
    keys: [
      "Dotted areas are the pin board",
      ...(extra.hatched.length > 0 ? ["Hatched faces are mitered"] : []),
      ...(extra.hidden.length > 0 ? ["Dashed lines are hidden edges"] : []),
    ],
    hidden,
    tailColor: speciesColor(design.tailBoard.species),
    pinColor: speciesColor(design.pinBoard.species),
  };
}
