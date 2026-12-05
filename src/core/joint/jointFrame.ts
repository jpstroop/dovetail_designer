import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import { miterStyleOf } from "./joint";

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
  /**
   * Whether the tails and the pin board in front of them end in one miter from the outer corner
   * to the inner corner, as in a mitered half-blind joint, so pins may come to a point at the
   * outer corner.
   */
  readonly endMiter: boolean;
}

/**
 * The suggested width of a miter band: a quarter of the width the other band leaves, at most the
 * pin board's thickness.
 */
export function suggestedMiter(design: SettledDesign, other: number): number {
  return Math.min(design.pinBoard.thickness, (design.width - other) * CONFIG.miterRatio);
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
        endMiter: false,
      };
    case "mitered":
      return {
        tailStart: 0,
        spanStart: joint.bottom ?? 0,
        spanEnd: width - (joint.top ?? 0),
        tailProud: proud,
        pinProud: proud,
        lap: 0,
        endMiter: false,
      };
    case "mitered_half_blind": {
      const banded = miterStyleOf(joint) === "half_pin";
      const bottom = joint.bottom ?? suggestedMiter(design, joint.top ?? 0);
      const top = joint.top ?? suggestedMiter(design, joint.bottom ?? 0);
      return {
        tailStart: 0,
        spanStart: banded ? bottom : 0,
        spanEnd: banded ? width - top : width,
        tailProud: 0,
        pinProud: 0,
        lap: 0,
        endMiter: true,
      };
    }
    case "through":
      return {
        tailStart: 0,
        spanStart: 0,
        spanEnd: width,
        tailProud: proud,
        pinProud: proud,
        lap: 0,
        endMiter: false,
      };
  }
}
