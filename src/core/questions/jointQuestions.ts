import { capitalize } from "../capitalize";
import type { Design } from "../design/design";
import { jointOfType } from "../design/designOfType";
import type { Suggestions } from "../design/suggestions";
import { withJoint } from "../design/withJoint";
import type { Edge } from "../joint/joint";
import type { EdgeMiteredJoint } from "../joint/joint";
import type { HalfBlindJoint } from "../joint/joint";
import type { JointEnd } from "../joint/joint";
import type { JointType } from "../joint/joint";
import type { MiterStyle } from "../joint/joint";
import type { MiteredCorners } from "../joint/joint";
import type { MiteredHalfBlindJoint } from "../joint/joint";
import type { MiteredJoint } from "../joint/joint";
import type { SecretMiteredJoint } from "../joint/joint";
import { JOINT_END_NAMES } from "../joint/joint";
import { JOINT_ENDS } from "../joint/joint";
import { JOINT_LABELS } from "../joint/joint";
import { JOINT_TYPES } from "../joint/joint";
import { MITER_STYLES } from "../joint/joint";
import { endOf } from "../joint/joint";
import { keptMiterStyle } from "../joint/joint";
import { miterStyleOf } from "../joint/joint";
import { miteredCorners } from "../joint/joint";
import { withEnd } from "../joint/joint";
import type { ChoiceQuestion } from "./question";
import type { NumberQuestion } from "./question";
import type { Question } from "./question";

/** What each joint type looks like, in a few words. */
export const JOINT_DETAILS: Readonly<Record<JointType, string>> = {
  through: "pins and tails show on both outside faces",
  half_blind: "a lap on the pin board hides the tail ends, as on a drawer front",
  mitered: "a through joint with the top or bottom corner mitered, or both",
  mitered_half_blind:
    "the pins show on the tail board like a through dovetail's, but the tails and the pin " +
    "board's lap meet in a miter along the corner, so nothing shows on the pin board; either " +
    "end can be mitered",
  secret_mitered:
    "also called a full-blind dovetail: both boards are lapped and meet in a miter, so the " +
    "corner looks like a plain miter and the dovetails are hidden",
};

const MITER_STYLE_LABELS: Readonly<Record<MiterStyle, string>> = {
  half_pin: "Half-pin",
  half_tail: "Half-tail",
};

const CORNERS: ReadonlyArray<readonly [MiteredCorners, string]> = [
  ["bottom", "Bottom"],
  ["top", "Top"],
  ["both", "Both"],
];

const EDGE_LABELS: Readonly<Record<Edge, { readonly miter: string; readonly end: string }>> = {
  top: { miter: "Top miter", end: "Top end" },
  bottom: { miter: "Bottom miter", end: "Bottom end" },
};

const EDGES: ReadonlyArray<Edge> = ["top", "bottom"];

/** The joint type, each with what it looks like; choosing one sets its sizes to suggestions. */
export function jointTypeQuestion(design: Design): ChoiceQuestion<JointType> {
  return {
    kind: "choice",
    label: "Joint type",
    chosen: design.joint.type,
    choices: JOINT_TYPES.map((type) => ({
      value: type,
      label: JOINT_LABELS[type],
      detail: JOINT_DETAILS[type],
      choose: () => withJoint(design, jointOfType(design, type)),
    })),
  };
}

/** The lap of a half-blind joint, or of each board of a secret mitered joint. */
export function lapQuestion(
  design: Design,
  joint: HalfBlindJoint | SecretMiteredJoint,
): NumberQuestion {
  return {
    kind: "number",
    label: "Lap",
    quantity: "lap",
    value: joint.lap,
    suggested: undefined,
    fields: ["joint.lap"],
    answer: (lap) => withJoint(design, { ...joint, lap }),
  };
}

/** How far a secret mitered joint's first pin is from each edge, following its suggestion. */
export function edgeQuestion(
  design: Design,
  joint: SecretMiteredJoint,
  suggestions: Suggestions,
): NumberQuestion {
  return {
    kind: "number",
    label: "Edge to first pin",
    quantity: "miter",
    value: joint.edge,
    suggested: {
      suggestion: suggestions.edge,
      reset: withJoint(design, { ...joint, edge: undefined }),
    },
    fields: ["joint.edge"],
    answer: (edge) => withJoint(design, { ...joint, edge }),
  };
}

/** The width of the miter at one edge; nothing while that edge isn't mitered. */
export function miterWidthQuestion(
  design: Design,
  joint: EdgeMiteredJoint,
  edge: Edge,
): NumberQuestion | undefined {
  const value = joint[edge];
  if (value === undefined) {
    return undefined;
  }
  return {
    kind: "number",
    label: EDGE_LABELS[edge].miter,
    quantity: "miter",
    value,
    suggested: undefined,
    fields: [`joint.${edge}`],
    answer: (width) => withJoint(design, { ...joint, [edge]: width }),
  };
}

/** Which corners a mitered joint miters, a newly mitered corner taking its suggested width. */
export function miteredCornersQuestion(
  design: Design,
  joint: MiteredJoint,
  suggestions: Suggestions,
): ChoiceQuestion<MiteredCorners> {
  return {
    kind: "choice",
    label: "Mitered corners",
    chosen: miteredCorners(joint),
    choices: CORNERS.map(([corners, label]) => ({
      value: corners,
      label,
      detail: undefined,
      choose: () =>
        withJoint(design, {
          ...joint,
          top: corners === "bottom" ? undefined : (joint.top ?? suggestions.miter.top),
          bottom: corners === "top" ? undefined : (joint.bottom ?? suggestions.miter.bottom),
        }),
    })),
  };
}

/** Whether a half pin or a half tail sits beside a mitered joint's miters. */
export function miterStyleQuestion(
  design: Design,
  joint: MiteredJoint,
): ChoiceQuestion<MiterStyle> {
  return {
    kind: "choice",
    label: "Miter style",
    chosen: miterStyleOf(joint),
    choices: MITER_STYLES.map((style) => ({
      value: style,
      label: MITER_STYLE_LABELS[style],
      detail: undefined,
      choose: () => withJoint(design, { ...joint, miterStyle: keptMiterStyle(style) }),
    })),
  };
}

/**
 * How one end of a mitered half-blind joint finishes: a butt end, a half-pin miter or a half-tail
 * miter, a newly mitered end taking its suggested width.
 */
export function jointEndQuestion(
  design: Design,
  joint: MiteredHalfBlindJoint,
  edge: Edge,
  suggestions: Suggestions,
): ChoiceQuestion<JointEnd> {
  return {
    kind: "choice",
    label: EDGE_LABELS[edge].end,
    chosen: endOf(joint, edge),
    choices: JOINT_ENDS.map((end) => ({
      value: end,
      label: capitalize(JOINT_END_NAMES[end]),
      detail: undefined,
      choose: () => withJoint(design, withEnd(joint, edge, end, suggestions.miter[edge])),
    })),
  };
}

function presentWidths(
  design: Design,
  joint: EdgeMiteredJoint,
  edge: Edge,
): ReadonlyArray<NumberQuestion> {
  const width = miterWidthQuestion(design, joint, edge);
  return width === undefined ? [] : [width];
}

/**
 * The sizes the design's joint type takes, in order: a lap; a secret mitered joint's lap and the
 * distance from each edge to its first pin; a mitered joint's corners, the width of each miter and
 * what sits beside them; or each end of a mitered half-blind joint with its miter's width.
 */
export function jointQuestions(design: Design, suggestions: Suggestions): ReadonlyArray<Question> {
  const { joint } = design;
  switch (joint.type) {
    case "through":
      return [];
    case "half_blind":
      return [lapQuestion(design, joint)];
    case "secret_mitered":
      return [lapQuestion(design, joint), edgeQuestion(design, joint, suggestions)];
    case "mitered":
      return [
        miteredCornersQuestion(design, joint, suggestions),
        ...EDGES.flatMap((edge) => presentWidths(design, joint, edge)),
        miterStyleQuestion(design, joint),
      ];
    case "mitered_half_blind":
      return EDGES.flatMap((edge) => [
        jointEndQuestion(design, joint, edge, suggestions),
        ...presentWidths(design, joint, edge),
      ]);
  }
}
