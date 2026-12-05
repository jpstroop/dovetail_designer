import type { Joint } from "./joint";
import { miterStyleOf } from "./joint";

/** Which edges of the joint end in a half tail instead of an end pin. */
export interface HalfTails {
  readonly bottom: boolean;
  readonly top: boolean;
}

const NONE: HalfTails = { bottom: false, top: false };
const BOTH: HalfTails = { bottom: true, top: true };

/**
 * The edges of a joint that end in a half tail: the mitered edges of a half-tail mitered joint,
 * and both edges of a half-tail mitered half-blind joint.
 */
export function halfTails(joint: Joint): HalfTails {
  switch (joint.type) {
    case "through":
    case "half_blind":
      return NONE;
    case "mitered":
      if (miterStyleOf(joint) !== "half_tail") return NONE;
      return { bottom: joint.bottom !== undefined, top: joint.top !== undefined };
    case "mitered_half_blind":
      return miterStyleOf(joint) === "half_tail" ? BOTH : NONE;
  }
}

/** How many edges end in a half tail: 0, 1 or 2. */
export function halfTailCount(ends: HalfTails): number {
  return Number(ends.bottom) + Number(ends.top);
}
