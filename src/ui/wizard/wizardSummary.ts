import type { Design } from "../../core/design/design";
import type { SettledDesign } from "../../core/design/design";
import { settle } from "../../core/design/design";
import { tailCount } from "../../core/design/designName";
import { JOINT_LABELS } from "../../core/joint/joint";
import { LAYOUT_LABELS } from "../../core/layout/layout";
import { boardLine } from "../../core/summary";
import { formatLength } from "../../core/units/length";
import { formatSlope } from "../../core/units/slope";
import type { Screen } from "./wizardState";

/** One line of the wizard's summary and the screen that sets what it says. */
export interface SummaryLine {
  readonly screen: Screen;
  readonly label: string;
  readonly text: string;
}

function jointKind({ joint, units }: SettledDesign): string {
  const label = JOINT_LABELS[joint.type];
  switch (joint.type) {
    case "half_blind":
      return `${label}, ${formatLength(joint.lap, units)} lap`;
    case "secret_mitered":
      return `${label}, ${formatLength(joint.lap, units)} lap on each board`;
    case "mitered": {
      const corners =
        joint.top === undefined
          ? "the bottom corner"
          : joint.bottom === undefined
            ? "the top corner"
            : "both corners";
      const beside = joint.miterStyle === "half_tail" ? ", half tails beside the miters" : "";
      return `${label} at ${corners}${beside}`;
    }
    case "through":
    case "mitered_half_blind":
      return label;
  }
}

function jointText(design: Design, settled: SettledDesign): string {
  const { units, proud } = settled;
  const stands = proud > 0 ? `, ${formatLength(proud, units)} proud` : "";
  const chamfer =
    design.chamfer !== undefined && design.chamfer > 0
      ? `, ends chamfered ${formatLength(design.chamfer, units)}`
      : "";
  return `${jointKind(settled)}${stands}${chamfer}`;
}

/** The wizard's choices in a few lines: the joint, the size, the boards and the layout. */
export function wizardSummary(design: Design): ReadonlyArray<SummaryLine> {
  const settled = settle(design);
  const { units, width, slope, tailBoard, pinBoard } = settled;
  const tails = tailCount(design);
  return [
    { screen: "joint", label: "Joint", text: jointText(design, settled) },
    {
      screen: "size",
      label: "Size",
      text: `${formatLength(width, units)} wide, ${formatSlope(slope)} slope`,
    },
    {
      screen: "size",
      label: "Boards",
      text: `${boardLine("Tail board", tailBoard, units)}; ${boardLine("Pin board", pinBoard, units)}`,
    },
    {
      screen: "layout",
      label: "Layout",
      text: `${LAYOUT_LABELS[design.layout.type]}, ${tails} ${tails === 1 ? "tail" : "tails"}`,
    },
  ];
}
