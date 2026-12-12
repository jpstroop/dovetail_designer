import { keyLineAt } from "../../core/drawing/dimensionPlan";
import type { Fitted } from "../../core/evaluate";
import { outlineLeft } from "../../core/drawing/layoutView";
import type { Note } from "../../core/drawing/note";
import type { ViewName } from "../../core/drawing/viewPlacement";
import type { Point2 } from "../../core/geometry/point";
import { UI } from "../uiConfig";
import type { Box } from "./figureBounds";
import { boxOf } from "./figureBounds";
import { emptyReach } from "./figureBounds";
import { extent } from "./figureBounds";
import { widen } from "./figureBounds";
import { hatchLines } from "./hatching";
import { stippleDots } from "./hatching";
import type { Label } from "./marks";
import type { Marking } from "./marks";
import type { MarkingPlans } from "./marks";
import type { Marks } from "./marks";
import { labelCorners } from "./marks";
import { marksOf } from "./marks";
import { noteLabel } from "./marks";
import { shortNumber } from "./shortNumber";
import { pathOf } from "./svgPath";
import { svgPoint } from "./svgPath";
import { tracedPath } from "./svgPath";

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
  /** The faces that slope, lightened under their hatching. */
  readonly hatched: ReadonlyArray<string>;
  /** Path data of the lines hatching the faces that slope. */
  readonly hatching: string;
  /** Path data of the edges hidden behind an end view's end, to dash. */
  readonly hiddenLines: string;
  /** The outlines of the pin board in the tail board's outside face, drawn unfilled. */
  readonly dotted: ReadonlyArray<string>;
  /** Path data of the dots filling the pin board's outlines, clear of the lap's label. */
  readonly dots: string;
  /** The lap's label, along it, shown whatever the marking. */
  readonly lapLabels: ReadonlyArray<Label>;
  /** The views' titles and the key to the fills, shown whatever the marking. */
  readonly titles: ReadonlyArray<Label>;
  readonly tailColor: string;
  readonly pinColor: string;
  /** The key to the fills and lines shown, each a sentence. */
  readonly keys: ReadonlyArray<string>;
  /** The views drawn, the main one first. */
  readonly views: ReadonlyArray<ViewName>;
  /** Whether the joint shows on neither face, so the main view is the view inside the laps. */
  readonly hidden: boolean;
  readonly marking: Marking;
  /** The dimensions, the running distances or the ruler; nothing for no marking. */
  readonly marks: Marks;
}

const { lineRatio: LINE_RATIO, padRatio: PAD_RATIO } = UI.figure;
const DOT_RADIUS = UI.hatching.dotRadius;

function hatchingOf(faces: ReadonlyArray<ReadonlyArray<Point2>>): string {
  return faces
    .flatMap(hatchLines)
    .map((line) => pathOf(line, false))
    .join(" ");
}

function dotPath([x, y]: Point2): string {
  const r = DOT_RADIUS;
  return `M ${shortNumber(x - r)},${y} a ${r},${r} 0 1,0 ${2 * r},0 a ${r},${r} 0 1,0 ${-2 * r},0`;
}

function stippleOf(
  faces: ReadonlyArray<ReadonlyArray<Point2>>,
  labels: ReadonlyArray<Label>,
  fontSize: number,
): string {
  const clear = labels.map((label) => extent(labelCorners(label, fontSize), fontSize * PAD_RATIO));
  return faces
    .flatMap(stippleDots)
    .map(svgPoint)
    .filter(
      ([x, y]) =>
        !clear.some(([low, high]) => x >= low[0] && x <= high[0] && y >= low[1] && y <= high[1]),
    )
    .map(dotPath)
    .join(" ");
}

function notesShown({ dimensions, ruler }: MarkingPlans, marking: Marking): number {
  switch (marking) {
    case "none":
    case "distances":
      return 0;
    case "dimensions":
      return dimensions.key.notes;
    case "ruler":
      return ruler.steps.length;
  }
}

function keyNotes(
  texts: ReadonlyArray<string>,
  plans: MarkingPlans,
  marking: Marking,
): ReadonlyArray<Note> {
  const skip = notesShown(plans, marking);
  return texts.map((text, index) => ({
    position: keyLineAt(plans.dimensions.key, skip + index),
    text,
    anchor: "middle",
  }));
}

function viewTitles(
  { design, view, ruler }: Pick<Fitted, "design" | "view" | "ruler">,
  marking: Marking,
): ReadonlyArray<Note> {
  if (marking !== "ruler") {
    return view.titles;
  }
  const left = outlineLeft(design);
  return view.titles.map((note) =>
    note.position[0] === left ? { ...note, position: [ruler.left, note.position[1]] } : note,
  );
}

/**
 * The layout drawing of a fitted joint, with the marks of the marking asked for. With the ruler,
 * the tail board reaches far enough left to take it, and its title starts at its new left edge.
 */
export function layoutFigure(
  drawing: Pick<Fitted, "design" | "view" | "dimensions" | "ruler">,
  marking: Marking,
): LayoutFigure {
  const { view } = drawing;
  const { fontSize } = drawing.dimensions;
  const reach = emptyReach();
  const marks = marksOf(drawing, marking, reach);
  const faces = marking === "ruler" ? [drawing.ruler.outline, ...view.tails.slice(1)] : view.tails;
  const tails = faces.map((face) => tracedPath(face, true, reach));
  const pins = view.pins.map((face) => tracedPath(face, true, reach));
  const dotted = view.dotted.map((face) => tracedPath(face, true, reach));
  const lapLabels = view.lapNotes.map((note): Label => ({ ...noteLabel(note), angle: 90 }));
  const titles = [...viewTitles(drawing, marking), ...keyNotes(view.keys, drawing, marking)].map(
    noteLabel,
  );
  for (const labels of [marks.labels, titles, lapLabels]) {
    for (const label of labels) {
      for (const corner of labelCorners(label, fontSize)) {
        widen(reach, corner);
      }
    }
  }
  return {
    box: boxOf(reach),
    fontSize: shortNumber(fontSize),
    lineWidth: shortNumber(fontSize * LINE_RATIO),
    tails,
    pins,
    hatched: view.hatched.map((face) => pathOf(face, true)),
    hatching: hatchingOf(view.hatched),
    hiddenLines: view.hiddenLines.map((line) => pathOf(line, false)).join(" "),
    dotted,
    dots: stippleOf(view.dotted, lapLabels, fontSize),
    lapLabels,
    titles,
    tailColor: view.tailColor,
    pinColor: view.pinColor,
    keys: view.keys,
    views: view.views,
    hidden: view.hidden,
    marking,
    marks,
  };
}
