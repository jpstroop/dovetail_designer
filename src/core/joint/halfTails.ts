import type { Joint } from "./joint";

/** Which edges of the joint end in a half tail beside a miter instead of an end pin. */
export interface HalfTails {
  readonly bottom: boolean;
  readonly top: boolean;
}

const NONE: HalfTails = { bottom: false, top: false };

/** The edges of a joint that end in a half tail: the mitered edges of a half-tail joint. */
export function halfTails(joint: Joint): HalfTails {
  if (joint.type !== "mitered" || joint.miterStyle !== "half_tail") return NONE;
  return { bottom: joint.bottom !== undefined, top: joint.top !== undefined };
}

/** How many edges end in a half tail: 0, 1 or 2. */
export function halfTailCount(ends: HalfTails): number {
  return Number(ends.bottom) + Number(ends.top);
}
