import type { Design } from "../../core/design/design";
import type { SettledDesign } from "../../core/design/design";
import { settle } from "../../core/design/design";
import { fullTails } from "../../core/design/designName";
import { JOINT_END_NAMES } from "../../core/joint/joint";
import type { MiteredCorners } from "../../core/joint/joint";
import { JOINT_LABELS } from "../../core/joint/joint";
import { endOf } from "../../core/joint/joint";
import { miteredCorners } from "../../core/joint/joint";
import { LAYOUT_LABELS } from "../controls/labels";
import { plural } from "../../core/plural";
import { boardLine } from "../../core/summary";
import { chamferPhrase } from "../../core/summary";
import { formatLength } from "../../core/units/length";
import { formatSlope } from "../../core/units/slope";
import type { Screen } from "./wizardState";

/** One line of the wizard's summary and the screen that sets what it says. */
export interface SummaryLine {
  readonly screen: Screen;
  readonly label: string;
  readonly text: string;
}

const CORNER_PHRASES: Readonly<Record<MiteredCorners, string>> = {
  bottom: "the bottom corner",
  top: "the top corner",
  both: "both corners",
};

function jointKind({ joint, units }: SettledDesign): string {
  const label = JOINT_LABELS[joint.type];
  switch (joint.type) {
    case "half_blind":
      return `${label}, ${formatLength(joint.lap, units)} lap`;
    case "secret_mitered":
      return `${label}, ${formatLength(joint.lap, units)} lap on each board`;
    case "mitered": {
      const beside = joint.miterStyle === "half_tail" ? ", half tails beside the miters" : "";
      return `${label} at ${CORNER_PHRASES[miteredCorners(joint)]}${beside}`;
    }
    case "mitered_half_blind":
      if (joint.top === undefined && joint.bottom === undefined) {
        return `${label}, butt ends`;
      }
      return (
        `${label}, top ${JOINT_END_NAMES[endOf(joint, "top")]}, ` +
        `bottom ${JOINT_END_NAMES[endOf(joint, "bottom")]}`
      );
    case "through":
      return label;
  }
}

function jointText(design: Design, settled: SettledDesign): string {
  const { units, proud } = settled;
  const stands = proud > 0 ? `, ${formatLength(proud, units)} proud` : "";
  return `${jointKind(settled)}${stands}${chamferPhrase(design.chamfer, units)}`;
}

/** The wizard's choices in a few lines: the joint, the size, the boards and the layout. */
export function wizardSummary(design: Design): ReadonlyArray<SummaryLine> {
  const settled = settle(design);
  const { units, width, slope, tailBoard, pinBoard } = settled;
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
      text: [
        boardLine("Tail board", tailBoard, units),
        boardLine("Pin board", pinBoard, units),
      ].join("; "),
    },
    {
      screen: "layout",
      label: "Layout",
      text: `${LAYOUT_LABELS[design.layout.type]}, ${plural(fullTails(design), "tail")}`,
    },
  ];
}
