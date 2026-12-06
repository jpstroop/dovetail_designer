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
 * What a mitered joint has at a mitered edge: an end pin beside a miter, with the miter cut from
 * what would be a wide end pin, or a half tail, with the miter cut from what would be a wide end
 * tail.
 */
export type MiterStyle = "half_pin" | "half_tail";

/** Every miter style. */
export const MITER_STYLES: ReadonlyArray<MiterStyle> = ["half_pin", "half_tail"];

/** A through dovetail whose top or bottom corner, or both, is mitered. */
export interface MiteredJoint {
  readonly type: "mitered";
  /** Width of the top miter band, in millimeters; none when left out. */
  readonly top?: number | undefined;
  /** Width of the bottom miter band, in millimeters; none when left out. */
  readonly bottom?: number | undefined;
  /** What each mitered edge has beside its miter; a half pin when left out. */
  readonly miterStyle?: MiterStyle | undefined;
}

/**
 * A dovetail whose tails, and the pin board in front of them, meet in one miter running the full
 * length of the corner from the outer corner to the inner corner: the pins show on the tail
 * board's outside face, nothing shows on the pin board's, both edges show a miter, and a half
 * tail runs to each edge.
 */
export interface MiteredHalfBlindJoint {
  readonly type: "mitered_half_blind";
}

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

/** A joint with a miter. */
export type AnyMiteredJoint = MiteredJoint | MiteredHalfBlindJoint | SecretMiteredJoint;

/** Every kind of joint, the default first. */
export const JOINT_TYPES: ReadonlyArray<JointType> = [
  "through",
  "half_blind",
  "mitered",
  "mitered_half_blind",
  "secret_mitered",
];

/** Whether a joint has a miter, so both boards must be the same thickness. */
export function hasMiter(joint: Joint): joint is AnyMiteredJoint {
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
 * Whether nothing can stand proud on a joint, because no end grain shows: a mitered half-blind
 * or a secret mitered joint.
 */
export function nothingProud(joint: Joint): boolean {
  switch (joint.type) {
    case "through":
    case "half_blind":
    case "mitered":
      return false;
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

/** Each joint type's label, as the controls show it. */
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

/** The miter style a mitered joint has when it doesn't say. */
export const DEFAULT_MITER_STYLE: MiterStyle = "half_pin";

/** A mitered joint's miter style, a half pin when left out. */
export function miterStyleOf(joint: MiteredJoint): MiterStyle {
  return joint.miterStyle ?? DEFAULT_MITER_STYLE;
}
