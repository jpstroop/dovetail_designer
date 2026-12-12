import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Face } from "../geometry/face";
import type { Point2 } from "../geometry/point";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { edgesAt } from "../layout/pinLayout";
import { formatLength } from "../units/length";
import type { Dimension } from "./dimensionPlan";
import type { DimensionPlan } from "./dimensionPlan";
import { chain } from "./dimensionPlan";
import { keyLineAt } from "./dimensionPlan";
import { textWidth } from "./dimensionPlan";
import { outlineLeft } from "./layoutView";
import { tailBoardOutline } from "./layoutView";
import type { Note } from "./note";
import type { RulerReadings } from "./rulerReadings";
import { rulerReadings } from "./rulerReadings";
import { viewPlacement } from "./viewPlacement";

/**
 * The layout drawing's ruler, drawn instead of the dimensions: a ruler laid diagonally across the
 * tail board's face, its 0 on the bottom edge farther from the end of the board and its span on
 * the top edge nearer it, with a line square from it through each tail's center to the end of the
 * tail board, and past the end, dimensions from each tail's center out to its sides.
 */
export interface RulerPlan {
  readonly readings: RulerReadings;
  /** The left edge of the tail board's outline, past the ruler and its readings. */
  readonly left: number;
  /** The tail board's outline in the main view, reaching far enough left to take the ruler. */
  readonly outline: Face;
  /** The ruler's edge, from its 0 on the bottom edge to its span on the top edge. */
  readonly ruler: readonly [Point2, Point2];
  /** Each tail's line, from the ruler square across to the end of the tail board. */
  readonly carries: ReadonlyArray<readonly [Point2, Point2]>;
  /** Past the end of the board, from each tail's center to its low side and to its high side. */
  readonly dimensions: ReadonlyArray<Dimension>;
  /**
   * The readings: the ruler's 0 and span at its ends, each tail's center beside the ruler, and
   * any center-to-side distance too long for its dimension, beside it.
   */
  readonly labels: ReadonlyArray<Note>;
  /** How to use the ruler, a line each, where the dimensions' notes go, so the key follows them. */
  readonly steps: ReadonlyArray<Note>;
}

function stepTexts(span: string, step: string, offBy: string | undefined): ReadonlyArray<string> {
  return [
    `Lay a ruler with 0 on the bottom edge and ${span} on the top edge.`,
    "Mark each tail’s center at its reading on the ruler.",
    "Square each mark across to the end.",
    "From each center mark, measure out to each side by the distances shown.",
    ...(offBy === undefined
      ? []
      : [`Readings are to the nearest ${step}, so a center is at most ${offBy} off.`]),
  ];
}

/**
 * Plans the ruler of a fitted joint's layout drawing, from the dimension plan's font size and the
 * place of its notes. The ruler's span end sits just clear of the baseline and its 0 end farther
 * left, and the tail board's outline reaches past the 0 end and the center readings. The
 * center-to-side dimensions run along the end of the board where the end chain goes, labeled to
 * the nearest reading step.
 */
export function rulerPlan(
  design: SettledDesign,
  { frame, layout }: FittedJoint,
  sections: JointSections,
  { fontSize, key }: Pick<DimensionPlan, "fontSize" | "key">,
): RulerPlan {
  const { width, units } = design;
  const pad = fontSize * CONFIG.ruler.gap;
  const lift = fontSize * CONFIG.ruler.lift;
  const spacing = fontSize * CONFIG.dimensions.columnSpacing;
  const readings = rulerReadings(
    width,
    layout.tails.map((tail) => edgesAt(tail, -layout.inset)),
    units,
  );
  const { span, tails, offBy } = readings;
  const top = -design.pinBoard.thickness - pad;
  const slant = Math.sqrt(Math.max(0, span * span - width * width)) / width;
  const onRuler = (v: number): Point2 => [top - slant * (width - v), v];
  const clear = pad + (slant * fontSize) / 2;
  const zero = onRuler(0);
  const zeroText = formatLength(0, units);
  const centers = tails.map(({ center }): Note => ({
    position: [onRuler(center.at)[0] - clear, center.at],
    text: formatLength(center.reading, units),
    anchor: "end",
  }));
  const end = -frame.tailStart;
  const endAt = end + (viewPlacement(design)?.shift ?? 0);
  const chains = tails.map(({ sides, center, toSide }) =>
    chain({
      edges: [sides[0], center.at, sides[1]],
      place: (v) => [endAt, v],
      first: frame.tailProud - end + spacing,
      step: spacing,
      fontSize,
      format: () => formatLength(toSide, units),
    }),
  );
  const leftmost = Math.min(
    zero[0] - textWidth(zeroText, fontSize) / 2,
    ...centers.map(({ position, text }) => position[0] - textWidth(text, fontSize)),
  );
  const step = formatLength(CONFIG.ruler.readingStep[units], units);
  const left = Math.min(outlineLeft(design), leftmost - pad);
  return {
    readings,
    left,
    outline: tailBoardOutline(design, sections.tails, left),
    ruler: [zero, onRuler(width)],
    carries: tails.map(({ center }) => [onRuler(center.at), [end, center.at]]),
    dimensions: chains.flatMap((item) => item.dimensions),
    labels: [
      { position: [zero[0], -lift], text: zeroText, anchor: "middle" },
      { position: [top, width + lift], text: formatLength(span, units), anchor: "middle" },
      ...centers,
      ...chains.flatMap((item) => item.labels),
    ],
    steps: stepTexts(
      formatLength(span, units),
      step,
      offBy > 0 ? formatLength(offBy, units) : undefined,
    ).map((text, line): Note => ({ position: keyLineAt(key, line), text, anchor: "end" })),
  };
}
