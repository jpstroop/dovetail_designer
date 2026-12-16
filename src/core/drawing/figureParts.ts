import type { Span } from "../geometry/point";
import type { KeyPlace } from "./dimensionPlan";
import { keyLineAt } from "./dimensionPlan";
import type { Reach } from "./figureBounds";
import { reachOf } from "./figureBounds";
import type { LayoutView } from "./layoutView";
import type { Label } from "./marks";
import { labelCorners } from "./marks";
import { svgPoint } from "./svgPath";

/** Where the parts of the layout drawing that belong together are, in millimeters, y down. */
export interface FigureParts {
  /** The main view's joint, from a little plain board before the baseline to its far side. */
  readonly joint: Readonly<Reach>;
  /** The joint with its dimensions or distances. */
  readonly marked: Readonly<Reach>;
  /** Each tail at its widest, down the drawing, top to bottom. */
  readonly tails: ReadonlyArray<Span>;
  /** Each view beside the main one, without its title. */
  readonly views: ReadonlyArray<Readonly<Reach>>;
  /** The lines of notes or steps and the key under the board, down the drawing. */
  readonly notes: Span;
  /** Every label. */
  readonly labels: ReadonlyArray<Readonly<Reach>>;
}

/** What {@link figureParts} finds the parts from. */
export interface PartsSpec {
  readonly view: LayoutView;
  readonly joint: Readonly<Reach>;
  readonly marked: Readonly<Reach>;
  readonly labels: ReadonlyArray<Label>;
  readonly fontSize: number;
  readonly key: KeyPlace;
  /** How many lines are under the board. */
  readonly lines: number;
}

/** The parts of a layout drawing, from its views, its joint's reach and its labels. */
export function figureParts({
  view,
  joint,
  marked,
  labels,
  fontSize,
  key,
  lines,
}: PartsSpec): FigureParts {
  return {
    joint,
    marked,
    tails: view.tailSpans.map(([low, high]): Span => [-high, -low]).reverse(),
    views: view.besideCorners.map((corners) => reachOf(corners.map(svgPoint))),
    notes: [-keyLineAt(key, 0)[1] - fontSize / 2, -keyLineAt(key, lines - 1)[1] + fontSize / 2],
    labels: labels.map((label) => reachOf(labelCorners(label, fontSize))),
  };
}
