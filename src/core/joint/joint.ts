import { CONFIG } from "../config";
import { everyOf } from "../everyOf";

/** A through dovetail: tails and pins both show on the outside faces. */
export interface ThroughJoint {
  readonly type: "through";
}

/** A half-blind dovetail: the pin board keeps a lap in front of the tail ends. */
export interface HalfBlindJoint {
  readonly type: "half_blind";
  /** Solid pin board thickness in front of the tails, in millimeters. */
  readonly lap: number;
}

/**
 * What a mitered or mitered half-blind joint has at a mitered edge: an end pin beside the miter,
 * with the miter cut from what would be a wide end pin, or a half tail, with the miter cut from
 * what would be a wide end tail.
 */
export type MiterStyle = (typeof MITER_STYLES)[number];

/** Every miter style. */
export const MITER_STYLES = ["half_pin", "half_tail"] as const;

/** A through dovetail whose top or bottom corner, or both, is mitered. */
export interface MiteredJoint {
  readonly type: "mitered";
  /** Width of the top miter, in millimeters; none when left out. */
  readonly top?: number | undefined;
  /** Width of the bottom miter, in millimeters; none when left out. */
  readonly bottom?: number | undefined;
  /** What each mitered edge has beside its miter; a half pin when left out. */
  readonly miterStyle?: MiterStyle | undefined;
}

/**
 * A dovetail whose pins run through the tail board like a through dovetail's, square-ended, so
 * their ends show on the tail board's outside face, while the tails' ends and the pin board's lap
 * between the pins meet in a 45° miter along the corner, so nothing shows on the pin board's
 * outside face. Each end is a butt end with an end pin, or carries a plain miter across it as a
 * mitered joint's does, with its own miter style.
 */
export interface MiteredHalfBlindJoint {
  readonly type: "mitered_half_blind";
  /** Width of the miter across the top end, in millimeters; a butt end when left out. */
  readonly top?: number | undefined;
  /** Width of the miter across the bottom end, in millimeters; a butt end when left out. */
  readonly bottom?: number | undefined;
  /** What the top end has beside its miter; a half pin when left out. Only with `top`. */
  readonly topStyle?: MiterStyle | undefined;
  /** What the bottom end has beside its miter; a half pin when left out. Only with `bottom`. */
  readonly bottomStyle?: MiterStyle | undefined;
}

/** A joint that may carry a miter across its top or bottom end. */
export type EdgeMiteredJoint = MiteredJoint | MiteredHalfBlindJoint;

/** One end of a mitered half-blind joint: a butt end, or a miter with a half pin or half tail. */
export type JointEnd = (typeof JOINT_ENDS)[number];

/** Every kind of end of a mitered half-blind joint, the default first. */
export const JOINT_ENDS = ["butt", ...MITER_STYLES] as const;

/** Each kind of end, named as in a sentence: "butt", "half-pin miter" or "half-tail miter". */
export const JOINT_END_NAMES: Readonly<Record<JointEnd, string>> = {
  butt: "butt",
  half_pin: "half-pin miter",
  half_tail: "half-tail miter",
};

/** The top or bottom end of a joint. */
export type Edge = "top" | "bottom";

/**
 * A dovetail hidden on both faces, also called a full-blind dovetail: each board keeps a lap on
 * its outside, the laps meet in a miter along the corner, the dovetails sit between the laps, and
 * at each edge a plain miter runs through the full thickness, so the assembled corner looks like
 * a plain miter. Its layout is always even.
 */
export interface SecretMiteredJoint {
  readonly type: "secret_mitered";
  /** Thickness each board keeps on its outside, in millimeters. */
  readonly lap: number;
  /**
   * How far the plain miter at each edge runs along the joint before the first pin, at the
   * baseline, in millimeters; half a tail when left out, spaced like a half tail.
   */
  readonly edge?: number | undefined;
}

/** How the two boards meet. */
export type Joint =
  ThroughJoint | HalfBlindJoint | MiteredJoint | MiteredHalfBlindJoint | SecretMiteredJoint;

/** The kind of joint. */
export type JointType = Joint["type"];

/** Which corners of a mitered joint are mitered. */
export type MiteredCorners = "bottom" | "top" | "both";

/** Which corners of a mitered joint carry a miter. */
export function miteredCorners({ top, bottom }: MiteredJoint): MiteredCorners {
  if (top === undefined) {
    return "bottom";
  }
  return bottom === undefined ? "top" : "both";
}

/** A joint with a miter. */
export type MiteredJointKind = MiteredJoint | MiteredHalfBlindJoint | SecretMiteredJoint;

/** Every kind of joint, the default first. */
export const JOINT_TYPES = everyOf<JointType>()([
  "through",
  "half_blind",
  "mitered",
  "mitered_half_blind",
  "secret_mitered",
]);

/** Whether a joint has a miter, so both boards must be the same thickness. */
export function hasMiter(joint: Joint): joint is MiteredJointKind {
  switch (joint.type) {
    case "through":
    case "half_blind":
      return false;
    case "mitered":
    case "mitered_half_blind":
    case "secret_mitered":
      return true;
  }
}

/**
 * Whether nothing can stand proud on a joint: a half-blind joint, whose lap hides the tails, or a
 * mitered half-blind or secret mitered joint.
 */
export function nothingProud(joint: Joint): boolean {
  switch (joint.type) {
    case "through":
    case "mitered":
      return false;
    case "half_blind":
    case "mitered_half_blind":
    case "secret_mitered":
      return true;
  }
}

/** Whether a joint takes only the even layout: a secret mitered joint. */
export function evenOnly(joint: Joint): boolean {
  switch (joint.type) {
    case "through":
    case "half_blind":
    case "mitered":
    case "mitered_half_blind":
      return false;
    case "secret_mitered":
      return true;
  }
}

/** Each joint type's label, as the controls and messages give it. */
export const JOINT_LABELS: Readonly<Record<JointType, string>> = {
  through: "Through",
  half_blind: "Half-blind",
  mitered: "Mitered",
  mitered_half_blind: "Mitered half-blind",
  secret_mitered: "Secret mitered",
};

/** A joint's name in messages, such as "a mitered half-blind joint". */
export function jointName(joint: Joint): string {
  return `a ${JOINT_LABELS[joint.type].toLowerCase()} joint`;
}

/** A mitered joint's miter style, a half pin when left out. */
export function miterStyleOf(joint: MiteredJoint): MiterStyle {
  return joint.miterStyle ?? CONFIG.miterStyle;
}

/** A miter style to keep on a joint: undefined when it is the default. */
export function keptMiterStyle(style: MiterStyle): MiterStyle | undefined {
  return style === CONFIG.miterStyle ? undefined : style;
}

/** Whether a joint may carry a miter across either end: a mitered or mitered half-blind joint. */
export function edgeMitered(joint: Joint): joint is EdgeMiteredJoint {
  return joint.type === "mitered" || joint.type === "mitered_half_blind";
}

const STYLE_KEYS: Readonly<Record<Edge, "topStyle" | "bottomStyle">> = {
  top: "topStyle",
  bottom: "bottomStyle",
};

/** What one end of a mitered half-blind joint is. */
export function endOf(joint: MiteredHalfBlindJoint, edge: Edge): JointEnd {
  if (joint[edge] === undefined) {
    return "butt";
  }
  return joint[STYLE_KEYS[edge]] ?? CONFIG.miterStyle;
}

/**
 * A mitered half-blind joint with one end changed: a butt end drops that end's miter, and a
 * mitered end keeps its width, or takes `width` when it had none.
 */
export function withEnd(
  joint: MiteredHalfBlindJoint,
  edge: Edge,
  end: JointEnd,
  width: number,
): MiteredHalfBlindJoint {
  const butt = end === "butt";
  return {
    ...joint,
    [edge]: butt ? undefined : (joint[edge] ?? width),
    [STYLE_KEYS[edge]]: butt ? undefined : keptMiterStyle(end),
  };
}
