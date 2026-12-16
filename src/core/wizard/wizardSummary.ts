import type { Design } from "../design/design";
import type { SettledDesign } from "../design/design";
import { settle } from "../design/design";
import { fullTails } from "../design/designName";
import { JOINT_END_NAMES } from "../joint/joint";
import type { MiteredCorners } from "../joint/joint";
import { JOINT_LABELS } from "../joint/joint";
import { endOf } from "../joint/joint";
import { miteredCorners } from "../joint/joint";
import { LAYOUT_LABELS } from "../questions/layoutQuestions";
import { plural } from "../plural";
import { boardLine } from "../summary";
import { chamferPhrase } from "../summary";
import { formatLength } from "../units/length";
import { formatSlope } from "../units/slope";
import type { WizardScreen } from "./wizardState";

/** One line of the wizard's summary and the screen that sets what it says. */
export interface SummaryLine {
  readonly screen: WizardScreen;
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
