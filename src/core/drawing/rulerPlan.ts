import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Face } from "../geometry/face";
import type { Point2 } from "../geometry/point";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { edgesAt } from "../layout/pinLayout";
import { formatLength } from "../units/length";
import type { DimensionPlan } from "./dimensionPlan";
import { keyLineAt } from "./dimensionPlan";
import { textWidth } from "./dimensionPlan";
import { outlineLeft } from "./layoutView";
import { tailBoardOutline } from "./layoutView";
import type { Note } from "./note";
import type { Reading } from "./rulerReadings";
import type { RulerReadings } from "./rulerReadings";
import { rulerReadings } from "./rulerReadings";

/**
 * The layout drawing's ruler, drawn instead of the dimensions: a ruler laid diagonally across the
 * tail board's face, its 0 on the bottom edge near the baseline and its span on the top edge, with
 * a line square from it through each tail's center to the end of the tail board, and the readings
 * for each tail's sides beside it.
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
  /**
   * The readings: the ruler's 0 and span at its ends, each tail's center beside the ruler, and the
   * readings for its sides, the upper one above its line and the lower one below, beside the
   * baseline.
   */
  readonly labels: ReadonlyArray<Note>;
  /** How to use the ruler, a line each, where the dimensions' notes go, so the key follows them. */
  readonly steps: ReadonlyArray<Note>;
}

function stepTexts(span: string, step: string, offBy: string | undefined): ReadonlyArray<string> {
  return [
    `Lay a ruler with 0 on the bottom edge and ${span} on the top edge.`,
    "Mark each tail’s center at its reading on the ruler.",
    "Mark its sides at the readings beside the tail.",
    "Square each mark across to the end.",
    ...(offBy === undefined
      ? []
      : [`Readings are to the nearest ${step}, so a mark is at most ${offBy} off.`]),
  ];
}

/**
 * Plans the ruler of a fitted joint's layout drawing, from the dimension plan's font size and the
 * place of its notes. The readings are for each tail's sides at the end of the tail board, as the
 * pin and tail table gives them. The ruler sits clear of the baseline by the widest side reading,
 * and the tail board's outline reaches past the ruler's far end and its readings.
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
  const baseline = -design.pinBoard.thickness;
  const readings = rulerReadings(
    width,
    layout.tails.map((tail) => edgesAt(tail, -layout.inset)),
    units,
  );
  const { span, tails, offBy } = readings;
  const shown = ({ reading }: Reading): string => formatLength(reading, units);
  const sides = tails.flatMap((tail) => [tail.low, tail.high].map(shown));
  const zero = baseline - Math.max(...sides.map((text) => textWidth(text, fontSize))) - 2 * pad;
  const slant = Math.sqrt(Math.max(0, span * span - width * width)) / width;
  const onRuler = (v: number): Point2 => [zero - slant * v, v];
  const clear = pad + (slant * fontSize) / 2;
  const spanText = formatLength(span, units);
  const far = onRuler(width);
  const centers = tails.map(({ center }): Note => ({
    position: [onRuler(center.at)[0] - clear, center.at],
    text: shown(center),
    anchor: "end",
  }));
  const sideAt = (reading: Reading, v: number): Note => ({
    position: [baseline - pad, v],
    text: shown(reading),
    anchor: "end",
  });
  const beside = tails.flatMap(({ low, center, high }) => [
    sideAt(high, center.at + lift),
    sideAt(low, center.at - lift),
  ]);
  const leftmost = Math.min(
    far[0] - textWidth(spanText, fontSize) / 2,
    ...centers.map(({ position, text }) => position[0] - textWidth(text, fontSize)),
  );
  const step = formatLength(CONFIG.ruler.readingStep[units], units);
  const left = Math.min(outlineLeft(design), leftmost - pad);
  return {
    readings,
    left,
    outline: tailBoardOutline(design, sections.tails, left),
    ruler: [onRuler(0), far],
    carries: tails.map(({ center }) => [onRuler(center.at), [-frame.tailStart, center.at]]),
    labels: [
      { position: [zero, -lift], text: formatLength(0, units), anchor: "middle" },
      { position: [far[0], width + lift], text: spanText, anchor: "middle" },
      ...centers,
      ...beside,
    ],
    steps: stepTexts(spanText, step, offBy > 0 ? formatLength(offBy, units) : undefined).map(
      (text, line): Note => ({ position: keyLineAt(key, line), text, anchor: "end" }),
    ),
  };
}
