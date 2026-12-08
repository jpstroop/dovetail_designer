import { CONFIG } from "../config";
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
  /**
   * Solid pin board thickness in front of the tails: 0 but for a half-blind or a secret mitered
   * joint.
   */
  readonly lap: number;
  /**
   * Solid tail board thickness on its outside, hiding the pins: 0 but for a secret mitered joint,
   * whose laps meet in a miter along the corner, and whose dovetails run only between the laps.
   */
  readonly tailLap: number;
  /**
   * Whether the tails' ends and the pin board's lap between the pins meet in a 45° miter from the
   * outer corner to the inner corner, as in a mitered half-blind joint, while the pins run
   * through the tail board.
   */
  readonly tailMiter: boolean;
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
        tailLap: 0,
        tailMiter: false,
      };
    case "mitered":
      return {
        tailStart: 0,
        spanStart: joint.bottom ?? 0,
        spanEnd: width - (joint.top ?? 0),
        tailProud: proud,
        pinProud: proud,
        lap: 0,
        tailLap: 0,
        tailMiter: false,
      };
    case "mitered_half_blind":
      return {
        tailStart: 0,
        spanStart: joint.bottom ?? 0,
        spanEnd: width - (joint.top ?? 0),
        tailProud: 0,
        pinProud: 0,
        lap: 0,
        tailLap: 0,
        tailMiter: true,
      };
    case "secret_mitered":
      return {
        tailStart: joint.lap,
        spanStart: 0,
        spanEnd: width,
        tailProud: 0,
        pinProud: 0,
        lap: joint.lap,
        tailLap: joint.lap,
        tailMiter: false,
      };
    case "through":
      return {
        tailStart: 0,
        spanStart: 0,
        spanEnd: width,
        tailProud: proud,
        pinProud: proud,
        lap: 0,
        tailLap: 0,
        tailMiter: false,
      };
  }
}
