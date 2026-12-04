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

/** A through dovetail whose top or bottom corner, or both, is mitered. */
export interface MiteredJoint {
  readonly type: "mitered";
  /** Width of the top miter band, in millimeters; none when left out. */
  readonly top?: number | undefined;
  /** Width of the bottom miter band, in millimeters; none when left out. */
  readonly bottom?: number | undefined;
}

/** How the two boards meet. */
export type Joint = ThroughJoint | HalfBlindJoint | MiteredJoint;

/** The kind of joint. */
export type JointType = Joint["type"];

/** Every kind of joint, the default first. */
export const JOINT_TYPES: ReadonlyArray<JointType> = ["through", "half_blind", "mitered"];
