import type { Dimension } from "./dimensionPlan";
import { textWidth } from "./dimensionPlan";
import type { Anchor } from "./note";
import type { Note } from "./note";
import type { Fitted } from "../evaluate";
import type { Point2 } from "../geometry/point";
import { rectangle } from "../geometry/point";
import { along } from "../geometry/vector";
import { CONFIG } from "../config";
import { everyOf } from "../everyOf";
import type { Reach } from "./figureBounds";
import { widen } from "./figureBounds";
import { shortNumber } from "./shortNumber";
import { svgPoint } from "./svgPath";
import { tracedPath } from "./svgPath";

/**
 * A line of text, centered vertically on its position and turned by `angle` degrees; `onWood`
 * marks a ruler reading set on the board, drawn with a halo to keep it legible on the wood.
 */
export interface Label {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly anchor: Anchor;
  readonly angle: number;
  readonly onWood: boolean;
}

/** Lines, filled arrowheads and labels: the dimensions, the running distances or the ruler. */
export interface Marks {
  readonly lines: ReadonlyArray<string>;
  readonly arrows: ReadonlyArray<string>;
  readonly labels: ReadonlyArray<Label>;
}

/** No marks at all. */
export const EMPTY_MARKS: Marks = { lines: [], arrows: [], labels: [] };

/**
 * What the layout drawing marks on the boards: nothing, the dimensions, the running distances or
 * a ruler laid diagonally across the tail board.
 */
export type Marking = "none" | "dimensions" | "distances" | "ruler";

/** Every marking, in the order the app offers them. */
export const MARKINGS = everyOf<Marking>()(["none", "dimensions", "distances", "ruler"]);

/** Each marking's name, as the app labels the choice. */
export const MARKING_LABELS: Readonly<Record<Marking, string>> = {
  none: "None",
  dimensions: "Dimensions",
  distances: "Distances from the top edge",
  ruler: "Diagonal ruler",
};

/** The plans of a fitted joint's markings. */
export type MarkingPlans = Pick<Fitted, "dimensions" | "ruler">;

const {
  arrowRatio: ARROW_RATIO,
  arrowWidth: ARROW_WIDTH,
  padRatio: PAD_RATIO,
  gapRatio: GAP_RATIO,
} = CONFIG.figure;

const DOWN_BACK: Point2 = [0, 1];

function arrowHead(tip: Point2, back: Point2, fontSize: number, reach: Reach): string {
  const arrow = fontSize * ARROW_RATIO;
  const half = arrow * ARROW_WIDTH;
  const normal: Point2 = [back[1], -back[0]];
  const base = along(tip, back, arrow);
  return tracedPath([tip, along(base, normal, half), along(base, normal, -half)], true, reach);
}

function readingDown({ start, end, offset }: Dimension): readonly [Point2, Point2, number] {
  return end[1] > start[1] ? [end, start, -offset] : [start, end, offset];
}

function dimensionMarks(dimension: Dimension, fontSize: number, reach: Reach): Marks {
  const [start, end, offset] = readingDown(dimension);
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const t: Point2 = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
  const normal: Point2 = [t[1], -t[0]];
  const out: Point2 = [normal[0] * Math.sign(offset), normal[1] * Math.sign(offset)];
  const from = along(start, normal, offset);
  const to = along(end, normal, offset);
  const gap = fontSize * GAP_RATIO;
  const extensions = [
    [along(start, out, gap), along(from, out, gap)],
    [along(end, out, gap), along(to, out, gap)],
  ].map((points) => tracedPath(points, false, reach));
  const middle: Point2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const room = dimension.label === "" ? 0 : textWidth(dimension.label, fontSize) / 2;
  const clear = Math.min(room + (room > 0 ? fontSize * PAD_RATIO : 0), length / 2);
  const line = [
    tracedPath([from, along(middle, t, -clear)], false, reach),
    tracedPath([along(middle, t, clear), to], false, reach),
  ];
  const [x, y] = svgPoint(middle);
  const labels: ReadonlyArray<Label> =
    dimension.label === ""
      ? []
      : [
          {
            x,
            y,
            text: dimension.label,
            anchor: "middle",
            angle: shortNumber((Math.atan2(-t[1], t[0]) * 180) / Math.PI),
            onWood: false,
          },
        ];
  return {
    lines: [...extensions, ...line],
    arrows: [arrowHead(from, t, fontSize, reach), arrowHead(to, [-t[0], -t[1]], fontSize, reach)],
    labels,
  };
}

/** A note of the drawing as a level label, y down. */
export function noteLabel({ position, text, anchor }: Note): Label {
  const [x, y] = svgPoint(position);
  return { x, y, text, anchor, angle: 0, onWood: false };
}

function readingLabel(note: Note): Label {
  return { ...noteLabel(note), onWood: true };
}

function merged(parts: ReadonlyArray<Marks>): Marks {
  return {
    lines: parts.flatMap((part) => part.lines),
    arrows: parts.flatMap((part) => part.arrows),
    labels: parts.flatMap((part) => part.labels),
  };
}

/** The four corners of the room a label's text takes, turned with it. */
export function labelCorners(label: Label, fontSize: number): ReadonlyArray<Point2> {
  const width = textWidth(label.text, fontSize);
  const start = label.anchor === "start" ? 0 : label.anchor === "end" ? -width : -width / 2;
  const radians = (label.angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const half = fontSize / 2;
  return rectangle([start, start + width], [-half, half]).map(([a, b]): Point2 => [
    label.x + a * cos - b * sin,
    label.y + a * sin + b * cos,
  ]);
}

/** Widens a reach, in place, to take in the room every label's text takes. */
export function widenToLabels(reach: Reach, labels: ReadonlyArray<Label>, fontSize: number): void {
  for (const label of labels) {
    for (const corner of labelCorners(label, fontSize)) {
      widen(reach, corner);
    }
  }
}

/**
 * The marks of a marking: the dimensions with their notes, the running distances with their
 * leaders and the arrows down each column, or the ruler with its lines, readings, steps and
 * center-to-side dimensions; nothing for none. Widens `joint` to take in the joint's dimensions or
 * distances with their labels, and `reach` to take in the ruler and the lines from it.
 */
export function marksOf(
  { dimensions: plan, ruler }: MarkingPlans,
  marking: Marking,
  reach: Reach,
  joint: Reach,
): Marks {
  switch (marking) {
    case "none":
      return EMPTY_MARKS;
    case "dimensions": {
      const marks = merged(
        plan.dimensions.map((dimension) => dimensionMarks(dimension, plan.fontSize, joint)),
      );
      const notes = plan.notes.map(noteLabel);
      const beside = notes.slice(0, notes.length - plan.key.notes);
      widenToLabels(joint, [...marks.labels, ...beside], plan.fontSize);
      return { ...marks, labels: [...marks.labels, ...notes] };
    }
    case "distances": {
      const labels = plan.ordinates.map((ordinate) => noteLabel(ordinate.note));
      widenToLabels(joint, labels, plan.fontSize);
      return {
        lines: [
          ...plan.ordinates.map((ordinate) => tracedPath(ordinate.leader, false, joint)),
          ...plan.runs.map((run) => tracedPath(run.line, false, joint)),
        ],
        arrows: plan.runs.flatMap((run) =>
          run.arrows.map((tip) => arrowHead(tip, DOWN_BACK, plan.fontSize, joint)),
        ),
        labels,
      };
    }
    case "ruler": {
      const marks = merged(
        ruler.dimensions.map((dimension) => dimensionMarks(dimension, plan.fontSize, joint)),
      );
      const beside = ruler.beside.map(noteLabel);
      widenToLabels(joint, [...marks.labels, ...beside], plan.fontSize);
      return merged([
        {
          lines: [ruler.ruler, ...ruler.carries].map((line) => tracedPath(line, false, reach)),
          arrows: [],
          labels: [...ruler.labels.map(readingLabel), ...beside, ...ruler.steps.map(noteLabel)],
        },
        marks,
      ]);
    }
  }
}
