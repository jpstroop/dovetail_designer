import { speciesName } from "./boards/species";
import type { SettledDesign } from "./design/design";
import type { FittedJoint } from "./joint/fitJoint";
import { pinEdgesAt } from "./layout/pinLayout";
import { formatLength } from "./units/length";
import { formatSlope } from "./units/slope";
import { slopeDegrees } from "./units/slope";

/**
 * One pin or tail, for marking out: where it starts, measured up from the bottom edge along the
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

function jointLine(design: SettledDesign): string {
  const { joint, units, slope } = design;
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
      kind = `Mitered through dovetail (miters: ${miters.join(", ")})`;
      break;
    }
    case "through":
      kind = "Through dovetail";
      break;
  }
  const angle = slopeDegrees(slope).toFixed(1);
  return `${kind}, ${formatSlope(slope)} slope (${angle}°), ${formatLength(design.width, units)} wide`;
}

/** Summarizes a fitted joint. */
export function summarize(design: SettledDesign, fitted: FittedJoint): Summary {
  const { units, tailBoard, pinBoard, proud } = design;
  const { layout, chamfer } = fitted;
  const lines = [
    jointLine(design),
    `Tail board: ${formatLength(tailBoard.thickness, units)} thick, ${speciesName(tailBoard.species).toLowerCase()}`,
    `Pin board: ${formatLength(pinBoard.thickness, units)} thick, ${speciesName(pinBoard.species).toLowerCase()}`,
  ];
  if (proud > 0) {
    const ends = chamfer > 0 ? `, ends chamfered ${formatLength(chamfer, units)}` : "";
    lines.push(`Proud: ${formatLength(proud, units)}${ends}`);
  }
  const rows = layout.pins.flatMap((pin, index): ReadonlyArray<SummaryRow> => {
    const [low, high] = pinEdgesAt(pin, layout.inset);
    const pinRow: SummaryRow = {
      kind: "pin",
      number: index + 1,
      from: pin.low,
      baseline: pin.high - pin.low,
      end: high - low,
    };
    const tail = layout.tails[index];
    if (tail === undefined) return [pinRow];
    const width = tail[1] - tail[0];
    return [
      pinRow,
      {
        kind: "tail",
        number: index + 1,
        from: tail[0],
        baseline: width,
        end: width + 2 * layout.inset,
      },
    ];
  });
  return { lines, rows };
}
