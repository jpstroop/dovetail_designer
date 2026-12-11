import type { Joint } from "./joint";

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
