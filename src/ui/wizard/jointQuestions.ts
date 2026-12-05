import type { Design } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { jointOfType } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { MiterStyle } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import { defaultMiterStyle } from "../../core/joint/joint";
import { hasMiter } from "../../core/joint/joint";
import { miterStyleOf } from "../../core/joint/joint";
import type { Option } from "./question";
import type { Question } from "./question";
import { choiceQuestion } from "./question";
import { lengthQuestion } from "./question";

type Corners = "bottom" | "top" | "both";
type Edge = "bottom" | "top";

const JOINTS: ReadonlyArray<Option<JointType>> = [
  { value: "through", label: "Through", detail: "pins and tails show on both outside faces" },
  {
    value: "half_blind",
    label: "Half-blind",
    detail: "a lap on the pin board hides the tail ends, as on a drawer front",
  },
  {
    value: "mitered",
    label: "Mitered",
    detail: "a through joint with the top or bottom corner mitered, or both",
  },
  {
    value: "mitered_half_blind",
    label: "Mitered half-blind",
    detail:
      "the tails and the pin board meet in a miter along the corner, so the pins show only on " +
      "the tail board and both edges show a miter",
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

function banded(design: Design): boolean {
  const { joint } = design;
  return joint.type === "mitered_half_blind" && miterStyleOf(joint) === "half_pin";
}

function bandQuestion(edge: Edge): Question {
  return lengthQuestion({
    id: `band-${edge}`,
    prompt: `Width of the ${edge} miter, along the joint`,
    applies: banded,
    offer: (design) => miterOffer(design, edge),
    get: (design) => (hasMiter(design.joint) ? design.joint[edge] : undefined),
    set: (design, width) => withMiter(design, edge, width),
    optional: true,
  });
}

function withStyle(design: Design, style: MiterStyle): Design {
  const { joint } = design;
  if (!hasMiter(joint)) return design;
  const miterStyle = style === defaultMiterStyle(joint.type) ? undefined : style;
  if (joint.type === "mitered") return withJoint(design, { ...joint, miterStyle });
  return withJoint(design, { type: joint.type, miterStyle });
}

/**
 * The joint questions: its type, then a lap, or the miters and the miter style, then how far the
 * ends stand proud, but for a mitered half-blind joint, where nothing does.
 */
export const JOINT_QUESTIONS: ReadonlyArray<Question> = [
  choiceQuestion({
    id: "joint-type",
    prompt: "Joint type",
    options: JOINTS,
    get: (design) => design.joint.type,
    set: (design, type) => ({ ...design, joint: jointOfType(design, type) }),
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
    applies: (design) => hasMiter(design.joint),
    options: BESIDE,
    get: (design) => (hasMiter(design.joint) ? miterStyleOf(design.joint) : "half_pin"),
    set: withStyle,
  }),
  bandQuestion("bottom"),
  bandQuestion("top"),
  lengthQuestion({
    id: "proud",
    prompt: "How far pins and tails stand proud of the faces",
    hint: "With a half-blind joint, only the pins stand proud, since the lap hides the tails.",
    applies: (design) => design.joint.type !== "mitered_half_blind",
    offer: () => 0,
    get: (design) => design.proud,
    set: (design, proud) => ({ ...design, proud }),
    optional: true,
  }),
];
