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
 * What a mitered joint has beside each miter: an end pin, with the miter cut from what would be
 * a wide end pin, or a half tail whose outer side runs square to the miter, with the miter cut
 * from what would be a wide end tail.
 */
export type MiterStyle = "half_pin" | "half_tail";

/** Every choice beside a miter, the default first. */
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

/** How the two boards meet. */
export type Joint = ThroughJoint | HalfBlindJoint | MiteredJoint;

/** The kind of joint. */
export type JointType = Joint["type"];

/** Every kind of joint, the default first. */
export const JOINT_TYPES: ReadonlyArray<JointType> = ["through", "half_blind", "mitered"];
