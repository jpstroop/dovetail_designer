import { speciesName } from "./boards/species";
import type { SettledDesign } from "./design/design";
import type { FittedJoint } from "./joint/fitJoint";
import { miterStyleOf } from "./joint/joint";
import type { JointFrame } from "./joint/jointFrame";
import type { Part } from "./layout/pinLayout";
import { edgesAt } from "./layout/pinLayout";
import { formatLength } from "./units/length";
import { formatSlope } from "./units/slope";
import { slopeDegrees } from "./units/slope";

/**
 * One pin or tail, half tails included, for marking out: where it starts, measured up from the bottom edge along the
 * baseline, and its width at the baseline and at the end. A pin's end is its narrow face; a
 * tail's is its wide end.
 */
export interface SummaryRow {
  readonly kind: "pin" | "tail";
  /** Its number, counting from 1 at the bottom edge. */
  readonly number: number;
  readonly from: number;
  readonly baseline: number;
  readonly end: number;
}

/** A fitted joint described for people: a few lines about it and every pin and tail. */
export interface Summary {
  /** The joint, the two boards and any proud, one line each. */
  readonly lines: ReadonlyArray<string>;
  /** Every pin and tail, bottom to top. */
  readonly rows: ReadonlyArray<SummaryRow>;
}

function jointLine(design: SettledDesign, frame: JointFrame): string {
  const { joint, units, slope, width } = design;
  let kind: string;
  switch (joint.type) {
    case "half_blind":
      kind = `Half-blind dovetail with a ${formatLength(joint.lap, units)} lap`;
      break;
    case "mitered": {
      const edges: ReadonlyArray<readonly [string, number | undefined]> = [
        ["bottom", joint.bottom],
        ["top", joint.top],
      ];
      const miters = edges.flatMap(([name, miter]) =>
        miter === undefined ? [] : [`${name} ${formatLength(miter, units)}`],
      );
      const beside = joint.miterStyle === "half_tail" ? "; half tails at the miters" : "";
      kind = `Mitered through dovetail (miters: ${miters.join(", ")}${beside})`;
      break;
    }
    case "mitered_half_blind":
      kind =
        miterStyleOf(joint) === "half_tail"
          ? "Mitered half-blind dovetail (half tails at the edges)"
          : "Mitered half-blind dovetail (miters: " +
            `bottom ${formatLength(frame.spanStart, units)}, ` +
            `top ${formatLength(width - frame.spanEnd, units)})`;
      break;
    case "through":
      kind = "Through dovetail";
      break;
  }
  const angle = slopeDegrees(slope).toFixed(1);
  return `${kind}, ${formatSlope(slope)} slope (${angle}°), ${formatLength(width, units)} wide`;
}

/** Summarizes a fitted joint. */
export function summarize(design: SettledDesign, fitted: FittedJoint): Summary {
  const { units, tailBoard, pinBoard, proud } = design;
  const { frame, layout, chamfer } = fitted;
  const lines = [
    jointLine(design, frame),
    `Tail board: ${formatLength(tailBoard.thickness, units)} thick, ${speciesName(tailBoard.species).toLowerCase()}`,
    `Pin board: ${formatLength(pinBoard.thickness, units)} thick, ${speciesName(pinBoard.species).toLowerCase()}`,
  ];
  if (proud > 0) {
    const ends = chamfer > 0 ? `, ends chamfered ${formatLength(chamfer, units)}` : "";
    lines.push(`Proud: ${formatLength(proud, units)}${ends}`);
  }
  const row =
    (kind: SummaryRow["kind"], inset: number) =>
    (part: Part, index: number): SummaryRow => {
      const [low, high] = edgesAt(part, inset);
      return {
        kind,
        number: index + 1,
        from: part.low,
        baseline: part.high - part.low,
        end: high - low,
      };
    };
  const rows = [
    ...layout.pins.map(row("pin", layout.inset)),
    ...layout.tails.map(row("tail", -layout.inset)),
  ].sort((a, b) => a.from - b.from);
  return { lines, rows };
}
