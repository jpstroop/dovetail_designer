import { CONFIG } from "../../core/config";
import type { Anchor } from "../../core/drawing/dimensionPlan";
import type { Dimension } from "../../core/drawing/dimensionPlan";
import type { DimensionPlan } from "../../core/drawing/dimensionPlan";
import type { Note } from "../../core/drawing/dimensionPlan";
import type { LayoutView } from "../../core/drawing/layoutView";
import type { Point2 } from "../../core/geometry/point";

/** A rectangle of the figure, in millimeters, y down. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A line of text, centered vertically on its position and turned by `angle` degrees. */
export interface Label {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly anchor: Anchor;
  readonly angle: number;
}

/** Lines, filled arrowheads and labels: the dimensions, or the running distances. */
export interface Marks {
  readonly lines: ReadonlyArray<string>;
  readonly arrows: ReadonlyArray<string>;
  readonly labels: ReadonlyArray<Label>;
}

/** What the layout drawing marks on the boards: nothing, the dimensions or the running distances. */
export type Marking = "none" | "dimensions" | "distances";

/**
 * The layout drawing ready to draw, in millimeters with y down: the boards' faces as path data,
 * and the marks of its marking, inside `box`.
 */
export interface LayoutFigure {
  readonly box: Box;
  readonly fontSize: number;
  /** Stroke width of dimension lines and leaders. */
  readonly lineWidth: number;
  readonly tails: ReadonlyArray<string>;
  readonly pins: ReadonlyArray<string>;
  readonly tailColor: string;
  readonly pinColor: string;
  /** Whether the joint shows on neither face, so this is the view inside the laps. */
  readonly hidden: boolean;
  readonly marking: Marking;
  /** The dimensions or the running distances; nothing for no marking. */
  readonly marks: Marks;
}

const MARGIN = 5;
const ARROW_RATIO = 0.8;
const ARROW_WIDTH = 0.2;
const LINE_RATIO = 0.06;
const PAD_RATIO = 0.3;
const GAP_RATIO = 0.4;

type Vector = readonly [number, number];

function n(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function svgPoint([u, v]: Point2): Vector {
  return [n(u), n(-v)];
}

function pathOf(points: ReadonlyArray<Point2>, closed: boolean): string {
  const text = points.map((point) => svgPoint(point).join(",")).join(" L ");
  return `M ${text}${closed ? " Z" : ""}`;
}

function along(point: Point2, direction: Vector, distance: number): Point2 {
  return [point[0] + direction[0] * distance, point[1] + direction[1] * distance];
}

function textWidth(text: string, fontSize: number): number {
  return fontSize * text.length * CONFIG.dimensions.glyphWidth;
}

function arrowHead(tip: Point2, back: Vector, fontSize: number): string {
  const arrow = fontSize * ARROW_RATIO;
  const half = arrow * ARROW_WIDTH;
  const normal: Vector = [back[1], -back[0]];
  const base = along(tip, back, arrow);
  return pathOf([tip, along(base, normal, half), along(base, normal, -half)], true);
}

const DOWN_BACK: Vector = [0, 1];

function readingDown({ start, end, offset }: Dimension): readonly [Point2, Point2, number] {
  return end[1] > start[1] ? [end, start, -offset] : [start, end, offset];
}

function dimensionMarks(dimension: Dimension, fontSize: number): Marks {
  const [start, end, offset] = readingDown(dimension);
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const t: Vector = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
  const normal: Vector = [t[1], -t[0]];
  const out: Vector = [normal[0] * Math.sign(offset), normal[1] * Math.sign(offset)];
  const from = along(start, normal, offset);
  const to = along(end, normal, offset);
  const gap = fontSize * GAP_RATIO;
  const extensions = [
    [along(start, out, gap), along(from, out, gap)],
    [along(end, out, gap), along(to, out, gap)],
  ].map((points) => pathOf(points, false));
  const middle: Point2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const room = dimension.label === "" ? 0 : textWidth(dimension.label, fontSize) / 2;
  const clear = Math.min(room + (room > 0 ? fontSize * PAD_RATIO : 0), length / 2);
  const line = [
    pathOf([from, along(middle, t, -clear)], false),
    pathOf([along(middle, t, clear), to], false),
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
            angle: n((Math.atan2(-t[1], t[0]) * 180) / Math.PI),
          },
        ];
  return {
    lines: [...extensions, ...line],
    arrows: [arrowHead(from, t, fontSize), arrowHead(to, [-t[0], -t[1]], fontSize)],
    labels,
  };
}

function noteLabel({ position, text, anchor }: Note): Label {
  const [x, y] = svgPoint(position);
  return { x, y, text, anchor, angle: 0 };
}

function merged(parts: ReadonlyArray<Marks>): Marks {
  return {
    lines: parts.flatMap((part) => part.lines),
    arrows: parts.flatMap((part) => part.arrows),
    labels: parts.flatMap((part) => part.labels),
  };
}

function labelCorners(label: Label, fontSize: number): ReadonlyArray<Vector> {
  const width = textWidth(label.text, fontSize);
  const start = label.anchor === "start" ? 0 : label.anchor === "end" ? -width : -width / 2;
  const radians = (label.angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const half = fontSize / 2;
  const corners: ReadonlyArray<Vector> = [
    [start, -half],
    [start + width, -half],
    [start + width, half],
    [start, half],
  ];
  return corners.map(([a, b]): Vector => [
    label.x + a * cos - b * sin,
    label.y + a * sin + b * cos,
  ]);
}

function pathPoints(path: string): ReadonlyArray<Vector> {
  return [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((match): Vector => [
    Number(match[1]),
    Number(match[2]),
  ]);
}

function bounds(points: ReadonlyArray<Vector>): Box {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = Math.min(...xs) - MARGIN;
  const y = Math.min(...ys) - MARGIN;
  return {
    x: n(x),
    y: n(y),
    width: n(Math.max(...xs) + MARGIN - x),
    height: n(Math.max(...ys) + MARGIN - y),
  };
}

function marksOf(plan: DimensionPlan, marking: Marking): Marks {
  switch (marking) {
    case "none":
      return { lines: [], arrows: [], labels: [] };
    case "dimensions":
      return merged([
        ...plan.dimensions.map((dimension) => dimensionMarks(dimension, plan.fontSize)),
        { lines: [], arrows: [], labels: plan.notes.map(noteLabel) },
      ]);
    case "distances":
      return {
        lines: [
          ...plan.ordinates.map((ordinate) => pathOf(ordinate.leader, false)),
          ...plan.runs.map((run) => pathOf(run.line, false)),
        ],
        arrows: plan.runs.flatMap((run) =>
          run.arrows.map((tip) => arrowHead(tip, DOWN_BACK, plan.fontSize)),
        ),
        labels: plan.ordinates.map((ordinate) => noteLabel(ordinate.note)),
      };
  }
}

/** The layout drawing of a fitted joint, with the marks of the marking asked for. */
export function layoutFigure(
  view: LayoutView,
  plan: DimensionPlan,
  marking: Marking,
): LayoutFigure {
  const { fontSize } = plan;
  const marks = marksOf(plan, marking);
  const tails = view.tails.map((face) => pathOf(face, true));
  const pins = view.pins.map((face) => pathOf(face, true));
  const points = [
    ...[...tails, ...pins, ...marks.lines, ...marks.arrows].flatMap(pathPoints),
    ...marks.labels.flatMap((label) => labelCorners(label, fontSize)),
  ];
  return {
    box: bounds(points),
    fontSize: n(fontSize),
    lineWidth: n(fontSize * LINE_RATIO),
    tails,
    pins,
    tailColor: view.tailColor,
    pinColor: view.pinColor,
    hidden: view.hidden,
    marking,
    marks,
  };
}
