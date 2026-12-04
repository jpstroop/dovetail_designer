import type { SettledDesign } from "../design/design";

/**
 * Where the joint lies, in millimeters. The corner is modeled with the joint width along z; the
 * tail board's thickness runs along x from its outside face at x = 0, and the pin board's along y
 * from its outside face at y = 0.
 */
export interface JointFrame {
  /** y of the tails' ends and the pins' narrow faces: 0, or the lap. */
  readonly tailStart: number;
  /** z where the dovetails begin: 0, or the bottom miter's width. */
  readonly spanStart: number;
  /** z where the dovetails end: the width, less any top miter. */
  readonly spanEnd: number;
  /** How far the tails stand proud of the pin board's outside face. */
  readonly tailProud: number;
  /** How far the pins stand proud of the tail board's outside face. */
  readonly pinProud: number;
  /** Solid pin board thickness in front of the tails: 0 but for a half-blind joint. */
  readonly lap: number;
}

/** The frame of a design's joint. */
export function jointFrame(design: SettledDesign): JointFrame {
  const { joint, width, proud } = design;
  switch (joint.type) {
    case "half_blind":
      return {
        tailStart: joint.lap,
        spanStart: 0,
        spanEnd: width,
        tailProud: 0,
        pinProud: proud,
        lap: joint.lap,
      };
    case "mitered":
      return {
        tailStart: 0,
        spanStart: joint.bottom ?? 0,
        spanEnd: width - (joint.top ?? 0),
        tailProud: proud,
        pinProud: proud,
        lap: 0,
      };
    case "through":
      return {
        tailStart: 0,
        spanStart: 0,
        spanEnd: width,
        tailProud: proud,
        pinProud: proud,
        lap: 0,
      };
  }
}
