import type { Design } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { jointOfType } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { MiterStyle } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import type { SecretMiteredJoint } from "../../core/joint/joint";
import { DEFAULT_MITER_STYLE } from "../../core/joint/joint";
import { JOINT_LABELS } from "../../core/joint/joint";
import { miterStyleOf } from "../../core/joint/joint";
import { nothingProud } from "../../core/joint/joint";
import type { Option } from "./question";
import type { Question } from "./question";
import { choiceQuestion } from "./question";
import { lengthQuestion } from "./question";

type Corners = "bottom" | "top" | "both";
type Edge = "bottom" | "top";

const JOINTS: ReadonlyArray<Option<JointType>> = [
  {
    value: "through",
    label: JOINT_LABELS.through,
    detail: "pins and tails show on both outside faces",
  },
  {
    value: "half_blind",
    label: JOINT_LABELS.half_blind,
    detail: "a lap on the pin board hides the tail ends, as on a drawer front",
  },
  {
    value: "mitered",
    label: JOINT_LABELS.mitered,
    detail: "a through joint with the top or bottom corner mitered, or both",
  },
  {
    value: "mitered_half_blind",
    label: JOINT_LABELS.mitered_half_blind,
    detail:
      "the tails and the pin board meet in a miter along the corner, so the pins show only on " +
      "the tail board and both edges show a miter",
  },
  {
    value: "secret_mitered",
    label: JOINT_LABELS.secret_mitered,
    detail:
      "also called a full-blind dovetail: both boards are lapped and meet in a miter, so the " +
      "corner looks like a plain miter and the dovetails are hidden",
  },
];

const CORNERS: ReadonlyArray<Option<Corners>> = [
  { value: "bottom", label: "Bottom", detail: "miter the bottom corner" },
  { value: "top", label: "Top", detail: "miter the top corner" },
  { value: "both", label: "Both", detail: "miter both corners" },
];

const BESIDE: ReadonlyArray<Option<MiterStyle>> = [
  {
    value: "half_pin",
    label: "Half-pin",
    detail: "an end pin beside each miter, the miter cut from what would be a wide end pin",
  },
  {
    value: "half_tail",
    label: "Half-tail",
    detail:
      "a half tail beside each miter, square on its outer side, the miter cut from what would " +
      "be a wide end tail",
  },
];

function mitered(design: Design): MiteredJoint | undefined {
  return design.joint.type === "mitered" ? design.joint : undefined;
}

function secret(design: Design): SecretMiteredJoint | undefined {
  return design.joint.type === "secret_mitered" ? design.joint : undefined;
}

function withSecret(design: Design, sizes: Partial<SecretMiteredJoint>): Design {
  const joint = secret(design);
  return joint === undefined ? design : { ...design, joint: { ...joint, ...sizes } };
}

function withCorners(design: Design, corners: Corners): Design {
  const bottom = suggestions({ ...design, joint: { type: "mitered" } }).miterBottom;
  const top = suggestions({ ...design, joint: { type: "mitered", bottom } }).miterTop;
  return withJoint(design, {
    type: "mitered",
    bottom: corners === "top" ? undefined : bottom,
    top: corners === "bottom" ? undefined : top,
  });
}

function miterOffer(design: Design, edge: Edge): number {
  const others = { ...design, joint: { ...design.joint, [edge]: undefined } };
  const offered = suggestions(others);
  return edge === "top" ? offered.miterTop : offered.miterBottom;
}

function withMiter(design: Design, edge: Edge, width: number | undefined): Design {
  return { ...design, joint: { ...design.joint, [edge]: width } };
}

function miterQuestion(edge: Edge): Question {
  return lengthQuestion({
    id: `miter-${edge}`,
    prompt: `Width of the ${edge} miter, along the joint`,
    applies: (design) => mitered(design)?.[edge] !== undefined,
    offer: (design) => miterOffer(design, edge),
    get: () => undefined,
    set: (design, width) => withMiter(design, edge, width),
    optional: false,
  });
}

function withStyle(design: Design, style: MiterStyle): Design {
  const joint = mitered(design);
  if (joint === undefined) return design;
  return withJoint(design, {
    ...joint,
    miterStyle: style === DEFAULT_MITER_STYLE ? undefined : style,
  });
}

/**
 * The joint questions: its type, then a lap, a secret mitered joint's lap and edge to first pin, or a
 * mitered joint's miters and miter style, then how far the ends stand proud, but for a mitered
 * half-blind or a secret mitered joint, where nothing does.
 */
export const JOINT_QUESTIONS: ReadonlyArray<Question> = [
  choiceQuestion({
    id: "joint-type",
    prompt: "Joint type",
    options: JOINTS,
    get: (design) => design.joint.type,
    set: (design, type) => withJoint(design, jointOfType(design, type)),
  }),
  lengthQuestion({
    id: "lap",
    prompt: "Lap: the thickness the pin board keeps in front of the tails",
    applies: (design) => design.joint.type === "half_blind",
    offer: (design) => suggestions(design).lap,
    get: () => undefined,
    set: (design, lap) => ({ ...design, joint: { type: "half_blind", lap } }),
    optional: false,
  }),
  lengthQuestion({
    id: "secret-lap",
    prompt: "Lap: the thickness each board keeps on its outside, hiding the dovetails",
    applies: (design) => secret(design) !== undefined,
    offer: (design) => suggestions(design).lap,
    get: () => undefined,
    set: (design, lap) => withSecret(design, { lap }),
    optional: false,
  }),
  lengthQuestion({
    id: "secret-edge",
    prompt: "Edge to first pin",
    hint: "How far the plain miter runs at each edge before the first pin, measured at the baseline.",
    applies: (design) => secret(design) !== undefined,
    offer: (design) => suggestions(design).edge,
    get: () => undefined,
    set: (design, edge) => withSecret(design, { edge }),
    optional: true,
  }),
  choiceQuestion({
    id: "miter-corners",
    prompt: "Which corners are mitered?",
    applies: (design) => mitered(design) !== undefined,
    options: CORNERS,
    get: () => "bottom",
    set: withCorners,
  }),
  miterQuestion("bottom"),
  miterQuestion("top"),
  choiceQuestion({
    id: "beside-miter",
    prompt: "Which miter style?",
    applies: (design) => mitered(design) !== undefined,
    options: BESIDE,
    get: (design) => {
      const joint = mitered(design);
      return joint === undefined ? DEFAULT_MITER_STYLE : miterStyleOf(joint);
    },
    set: withStyle,
  }),
  lengthQuestion({
    id: "proud",
    prompt: "How far pins and tails stand proud of the faces",
    hint: "With a half-blind joint, only the pins stand proud, since the lap hides the tails.",
    applies: (design) => !nothingProud(design.joint),
    offer: () => 0,
    get: (design) => design.proud,
    set: (design, proud) => ({ ...design, proud }),
    optional: true,
  }),
];
