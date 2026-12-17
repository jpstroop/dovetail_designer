import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { edgesAt } from "../layout/pinLayout";
import { formatLength } from "../units/length";
import type { Dimension } from "./dimensionChain";
import type { DimensionPlan } from "./dimensionPlan";
import { chain } from "./dimensionChain";
import { chainDepth } from "./dimensionChain";
import { keyLineAt } from "./dimensionPlan";
import { textWidth } from "./dimensionChain";
import { usualFontSize } from "./dimensionPlan";
import type { LayoutView } from "./layoutView";
import { layoutView } from "./layoutView";
import type { Note } from "./note";
import type { RulerReadings } from "./rulerReadings";
import { rulerReadings } from "./rulerReadings";

/**
 * The layout drawing's ruler, drawn instead of the dimensions: a ruler laid diagonally across the
 * tail board's face, its 0 on the bottom edge farther from the end of the board and its span on
 * the top edge nearer it, with a line square from it through each tail's center to the end of the
 * tail board, and past the end, dimensions from each tail's center out to its sides.
 */
export interface RulerPlan {
  readonly readings: RulerReadings;
  /**
   * The layout views drawn with the ruler: the tail board's outline reaching left past the ruler
   * and its readings, which always reach past its usual outline, with the main view's title at
   * its new left edge, and any pin board's end clear of the dimensions past the end of the board.
   */
  readonly view: LayoutView;
  /** The ruler's edge, from its 0 on the bottom edge to its span on the top edge. */
  readonly ruler: readonly [Point2, Point2];
  /** Each tail's line, from the ruler square across to the end of the tail board. */
  readonly carries: ReadonlyArray<readonly [Point2, Point2]>;
  /** Past the end of the board, from each tail's center to its low side and to its high side. */
  readonly dimensions: ReadonlyArray<Dimension>;
  /** The readings on the tail board: the ruler's 0 and span at its ends, each tail's center beside the ruler. */
  readonly labels: ReadonlyArray<Note>;
  /** Past the end of the board, each center-to-side distance too long for its dimension, beside it. */
  readonly beside: ReadonlyArray<Note>;
  /** How to use the ruler, a line each, where the dimensions' notes go, so the key follows them. */
  readonly steps: ReadonlyArray<Note>;
}

function stepTexts(
  span: string,
  step: string,
  offBy: string | undefined,
  toSide: string | undefined,
): ReadonlyArray<string> {
  return [
    `Lay a ruler with 0 on the bottom edge and ${span} on the top edge.`,
    "Mark each tail’s center at its reading on the ruler.",
    "Square each mark across to the end.",
    "From each center mark, measure out to each side by the distances shown.",
    ...(toSide === undefined ? [] : [`Distances to the sides are to the nearest ${toSide}.`]),
    ...(offBy === undefined
      ? []
      : [`Readings are to the nearest ${step}, so a center is at most ${offBy} off.`]),
  ];
}

function oncePerTail(labels: ReadonlyArray<Note>, fontSize: number): ReadonlyArray<Note> {
  const [low, high] = labels;
  if (low === undefined || high === undefined) {
    return labels;
  }
  const [u, bottom] = low.position;
  const top = high.position[1];
  return top - bottom < fontSize ? [{ ...low, position: [u, (bottom + top) / 2] }] : labels;
}

/**
 * Plans the ruler of a fitted joint's layout drawing, from the dimension plan's font size and the
 * place of its notes. The ruler's span end sits just clear of the baseline and its 0 end farther
 * left, and the tail board's outline reaches past the 0 end and the center readings. The
 * center-to-side dimensions run along the end of the tail board, labeled to the nearest reading
 * step, with a step saying so whenever one is rounded, and any pin board's end moves right, clear
 * of them, and the end views stay where the dimensions put them. In text larger than usual, a tail whose two distances would run into each other shows
 * the one distance, the same both ways, at its center.
 */
export function rulerPlan(
  design: SettledDesign,
  { frame, layout }: FittedJoint,
  sections: JointSections,
  { fontSize, key, marked }: Pick<DimensionPlan, "fontSize" | "key" | "marked">,
): RulerPlan {
  const { width, units } = design;
  const pad = fontSize * CONFIG.ruler.gap;
  const lift = fontSize * CONFIG.ruler.lift;
  const spacing = fontSize * CONFIG.dimensions.columnSpacing;
  const readings = rulerReadings(
    width,
    layout.tails.map((tail) => edgesAt(tail, -layout.inset)),
    units,
    layout.ruler,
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
  const chains = tails.map(({ sides, center, toSide }) =>
    chain({
      edges: [sides[0], center.at, sides[1]],
      place: (v) => [end, v],
      first: frame.proud - end + spacing,
      step: spacing,
      fontSize,
      format: () => formatLength(toSide, units),
      typical: false,
      endLeaders: false,
    }),
  );
  const left =
    Math.min(
      zero[0] - textWidth(zeroText, fontSize) / 2,
      ...centers.map(({ position, text }) => position[0] - textWidth(text, fontSize)),
    ) - pad;
  const enlarged = fontSize > usualFontSize(width);
  const beside = chains.flatMap(({ labels }) =>
    enlarged ? oncePerTail(labels, fontSize) : labels,
  );
  const right = frame.proud + chainDepth({ labels: beside, leaders: [] }, spacing, fontSize);
  const step = formatLength(readings.step, units);
  return {
    readings,
    view: layoutView(design, frame, sections, { left, right, marked }, fontSize),
    ruler: [zero, onRuler(width)],
    carries: tails.map(({ center }) => [onRuler(center.at), [end, center.at]]),
    dimensions: chains.flatMap((item) => item.dimensions),
    labels: [
      { position: [zero[0], -lift], text: zeroText, anchor: "middle" },
      { position: [top, width + lift], text: formatLength(span, units), anchor: "middle" },
      ...centers,
    ],
    beside,
    steps: stepTexts(
      formatLength(span, units),
      step,
      offBy > 0 ? formatLength(offBy, units) : undefined,
      tails.some(
        ({ sides, toSide }) => Math.abs(toSide - (sides[1] - sides[0]) / 2) > CONFIG.sameLength,
      )
        ? formatLength(CONFIG.ruler.readingStep[units], units)
        : undefined,
    ).map((text, line): Note => ({ position: keyLineAt(key, line), text, anchor: "end" })),
  };
}
