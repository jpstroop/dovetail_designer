import { speciesName } from "./boards/species";
import type { SettledBoard } from "./design/design";
import type { SettledDesign } from "./design/design";
import type { FittedJoint } from "./joint/fitJoint";
import type { Edge } from "./joint/joint";
import { JOINT_END_NAMES } from "./joint/joint";
import type { MiteredHalfBlindJoint } from "./joint/joint";
import type { MiteredJoint } from "./joint/joint";
import { endOf } from "./joint/joint";
import type { Part } from "./layout/pinLayout";
import { edgesAt } from "./layout/pinLayout";
import type { Units } from "./units/length";
import { formatLength } from "./units/length";
import { formatSlope } from "./units/slope";
import { slopeDegrees } from "./units/slope";

/**
 * One pin, tail or plain miter, half tails included, for marking out: where it starts, measured
 * up from the bottom edge along the baseline, and its width at the baseline and at the end. A
 * pin's end is its narrow face; a tail's or a miter's is its wide end.
 */
export type SummaryRow = SummaryPart & (CountedPart | PlainMiter);

/** Where a row's part starts, and its width at the baseline and at the end. */
export interface SummaryPart {
  readonly from: number;
  readonly baseline: number;
  readonly end: number;
}

/** A pin or tail, by its number among its kind, counting from 1 at the bottom edge. */
export interface CountedPart {
  readonly kind: "pin" | "tail";
  readonly number: number;
}

/** A plain miter, by the edge it is at. */
export interface PlainMiter {
  readonly kind: "plainMiter";
  readonly edge: Edge;
}

/** The headings of the pin and tail table's columns, the part's name first. */
export const SUMMARY_COLUMNS = [
  "Part",
  "From the bottom edge",
  "At the baseline",
  "At the end",
] as const;

/** A row's part as the pin and tail table names it, such as `Pin 1` or `Bottom miter`. */
export function partName(row: SummaryRow): string {
  switch (row.kind) {
    case "pin":
      return `Pin ${row.number}`;
    case "tail":
      return `Tail ${row.number}`;
    case "plainMiter":
      return row.edge === "bottom" ? "Bottom miter" : "Top miter";
  }
}

/** A fitted joint described for people: a few lines about it and every pin and tail. */
export interface Summary {
  /** The joint, the two boards and any proud, one line each. */
  readonly lines: ReadonlyArray<string>;
  /** Every pin and tail, bottom to top. */
  readonly rows: ReadonlyArray<SummaryRow>;
}

function firstPin({ layout }: FittedJoint): number {
  return Math.min(...layout.pins.map(({ low }) => low));
}

function miterList({ top, bottom }: MiteredJoint, units: Units): string {
  const edges: ReadonlyArray<readonly [string, number | undefined]> = [
    ["bottom", bottom],
    ["top", top],
  ];
  return edges
    .flatMap(([name, miter]) =>
      miter === undefined ? [] : [`${name} ${formatLength(miter, units)}`],
    )
    .join(", ");
}

function endText(joint: MiteredHalfBlindJoint, edge: Edge, units: Units): string {
  const end = endOf(joint, edge);
  const width = joint[edge];
  const size = width === undefined ? "" : ` ${formatLength(width, units)}`;
  return `${edge}: ${JOINT_END_NAMES[end]}${size}`;
}

function halfBlindEnds(joint: MiteredHalfBlindJoint, units: Units): string {
  if (joint.top === undefined && joint.bottom === undefined) {
    return "butt ends";
  }
  return `${endText(joint, "top", units)}; ${endText(joint, "bottom", units)}`;
}

function jointKind({ joint, units }: SettledDesign, fitted: FittedJoint): string {
  switch (joint.type) {
    case "half_blind":
      return `Half-blind dovetail with a ${formatLength(joint.lap, units)} lap`;
    case "mitered": {
      const beside = joint.miterStyle === "half_tail" ? "; half tails at the miters" : "";
      return `Mitered through dovetail (miters: ${miterList(joint, units)}${beside})`;
    }
    case "mitered_half_blind":
      return `Mitered half-blind dovetail (${halfBlindEnds(joint, units)})`;
    case "secret_mitered":
      return (
        `Secret mitered dovetail with a ${formatLength(joint.lap, units)} lap on each board, ` +
        `first pin ${formatLength(firstPin(fitted), units)} from each edge`
      );
    case "through":
      return "Through dovetail";
  }
}

function jointLine(design: SettledDesign, fitted: FittedJoint): string {
  const { units, slope, width } = design;
  const kind = jointKind(design, fitted);
  const angle = slopeDegrees(slope).toFixed(1);
  return `${kind}, ${formatSlope(slope)} slope (${angle}°), ${formatLength(width, units)} wide`;
}

/** How far the proud ends are chamfered, to follow a description: ", ends chamfered 1⁄16″". */
export function chamferPhrase(chamfer: number | undefined, units: Units): string {
  return chamfer !== undefined && chamfer > 0
    ? `, ends chamfered ${formatLength(chamfer, units)}`
    : "";
}

/** A board described in one line, as in "Tail board: 3⁄4″ thick, ash". */
export function boardLine(name: string, board: SettledBoard, units: Units): string {
  const species = speciesName(board.species).toLowerCase();
  return `${name}: ${formatLength(board.thickness, units)} thick, ${species}`;
}

/**
 * A fitted joint's summary: a line each for the joint, the boards and any
 * proud, and a row for every pin and tail.
 */
export function summarize(design: SettledDesign, fitted: FittedJoint): Summary {
  const { units, tailBoard, pinBoard, proud } = design;
  const { layout, chamfer } = fitted;
  const lines = [
    jointLine(design, fitted),
    boardLine("Tail board", tailBoard, units),
    boardLine("Pin board", pinBoard, units),
    ...(proud > 0 ? [`Proud: ${formatLength(proud, units)}${chamferPhrase(chamfer, units)}`] : []),
  ];
  const measured = (part: Part, inset: number): SummaryPart => {
    const [low, high] = edgesAt(part, inset);
    return { from: part.low, baseline: part.high - part.low, end: high - low };
  };
  const counted =
    (kind: CountedPart["kind"], inset: number) =>
    (part: Part, index: number): SummaryRow => ({
      kind,
      number: index + 1,
      ...measured(part, inset),
    });
  const rows = [
    ...layout.pins.map(counted("pin", layout.inset)),
    ...layout.tails.map(counted("tail", -layout.inset)),
    ...layout.plainMiters.map((part): SummaryRow => ({
      kind: "plainMiter",
      edge: part.straightLow ? "bottom" : "top",
      ...measured(part, -layout.inset),
    })),
  ].sort((a, b) => a.from - b.from);
  return { lines, rows };
}
