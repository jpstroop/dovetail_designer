import type { Design } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { jointOfType } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { MiterStyle } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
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

function miterQuestion(edge: Edge): Question {
  return lengthQuestion({
    id: `miter-${edge}`,
    prompt: `Width of the ${edge} miter, along the joint`,
    applies: (design) => mitered(design)?.[edge] !== undefined,
    offer: (design) => {
      const others = { ...design, joint: { ...design.joint, [edge]: undefined } };
      const offered = suggestions(others);
      return edge === "top" ? offered.miterTop : offered.miterBottom;
    },
    get: () => undefined,
    set: (design, width) => ({ ...design, joint: { ...design.joint, [edge]: width } }),
    optional: false,
  });
}

/**
 * The joint questions: its type, then a lap, or the miters and what sits beside them, then how far
 * the ends stand proud.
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
    applies: (design) => mitered(design) !== undefined,
    options: BESIDE,
    get: () => "half_pin",
    set: (design, miterStyle) => {
      const joint = mitered(design) ?? { type: "mitered" };
      return withJoint(design, {
        ...joint,
        miterStyle: miterStyle === "half_pin" ? undefined : miterStyle,
      });
    },
  }),
  lengthQuestion({
    id: "proud",
    prompt: "How far pins and tails stand proud of the faces",
    hint: "With a half-blind joint, only the pins stand proud, since the lap hides the tails.",
    offer: () => 0,
    get: (design) => design.proud,
    set: (design, proud) => ({ ...design, proud }),
    optional: true,
  }),
];
