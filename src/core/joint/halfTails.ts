import type { Joint } from "./joint";
import { endOf } from "./joint";
import { miterStyleOf } from "./joint";

/**
 * Which edges of the joint end in a half tail instead of an end pin, or in a secret mitered
 * joint, a plain miter in a half tail's place.
 */
export interface HalfTails {
  readonly bottom: boolean;
  readonly top: boolean;
}

const NONE: HalfTails = { bottom: false, top: false };
const BOTH: HalfTails = { bottom: true, top: true };

/**
 * The edges of a joint that end in a half tail: the mitered edges of a half-tail mitered joint,
 * a mitered half-blind joint's half-tail miters, and both edges of a secret mitered joint.
 */
export function halfTails(joint: Joint): HalfTails {
  switch (joint.type) {
    case "through":
    case "half_blind":
      return NONE;
    case "mitered":
      if (miterStyleOf(joint) !== "half_tail") {
        return NONE;
      }
      return { bottom: joint.bottom !== undefined, top: joint.top !== undefined };
    case "mitered_half_blind":
      return {
        bottom: endOf(joint, "bottom") === "half_tail",
        top: endOf(joint, "top") === "half_tail",
      };
    case "secret_mitered":
      return BOTH;
  }
}

/**
 * A secret mitered joint's plain miters at its edges, in its half tails' places: a set width
 * from each edge to the first pin, or undefined to space each like a half tail.
 */
export interface MiterEdges {
  readonly width: number | undefined;
}

/** The plain miters at a joint's edges: a secret mitered joint's, and none for any other. */
export function miterEdgesOf(joint: Joint): MiterEdges | undefined {
  return joint.type === "secret_mitered" ? { width: joint.edge } : undefined;
}

/** How many edges end in a half tail: 0, 1 or 2. */
export function halfTailCount(ends: HalfTails): number {
  return Number(ends.bottom) + Number(ends.top);
}

/** Whether a joint's end pin rule applies: not when both edges end in half tails. */
export function endPinsApply(joint: Joint): boolean {
  const ends = halfTails(joint);
  return !(ends.bottom && ends.top);
}
