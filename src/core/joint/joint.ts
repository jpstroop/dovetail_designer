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
 * board's outside face, nothing shows on the pin board's, and both edges show a miter.
 */
export interface MiteredHalfBlindJoint {
  readonly type: "mitered_half_blind";
  /**
   * What each edge has: a half tail running to the edge, or a miter band beside an end pin; a
   * half tail when left out.
   */
  readonly miterStyle?: MiterStyle | undefined;
  /** Half-pin style only: the top miter band's width, in millimeters; its suggestion when left out. */
  readonly top?: number | undefined;
  /**
   * Half-pin style only: the bottom miter band's width, in millimeters; its suggestion when left
   * out.
   */
  readonly bottom?: number | undefined;
}

/** How the two boards meet. */
export type Joint = ThroughJoint | HalfBlindJoint | MiteredJoint | MiteredHalfBlindJoint;

/** The kind of joint. */
export type JointType = Joint["type"];

/** A joint with a miter. */
export type AnyMiteredJoint = MiteredJoint | MiteredHalfBlindJoint;

/** Every kind of joint, the default first. */
export const JOINT_TYPES: ReadonlyArray<JointType> = [
  "through",
  "half_blind",
  "mitered",
  "mitered_half_blind",
];

/** Whether a joint has a miter, so both boards must be the same thickness. */
export function hasMiter(joint: Joint): joint is AnyMiteredJoint {
  switch (joint.type) {
    case "through":
    case "half_blind":
      return false;
    case "mitered":
    case "mitered_half_blind":
      return true;
  }
}

/** The miter style a kind of mitered joint has when it doesn't say. */
export function defaultMiterStyle(type: AnyMiteredJoint["type"]): MiterStyle {
  return type === "mitered" ? "half_pin" : "half_tail";
}

/** A mitered joint's miter style, its default when left out. */
export function miterStyleOf(joint: AnyMiteredJoint): MiterStyle {
  return joint.miterStyle ?? defaultMiterStyle(joint.type);
}
