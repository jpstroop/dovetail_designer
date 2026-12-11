import { JOINT_LABELS } from "../joint/joint";
import { tailCount } from "../layout/layout";
import { plural } from "../plural";
import type { Design } from "./design";
import { suggestedTails } from "./suggestions";

/** How many full tails a design has: those set, a custom layout's, or the suggested count. */
export function fullTails(design: Design): number {
  return tailCount(design.layout) ?? suggestedTails(design);
}

/**
 * A name for a new design, after its joint and its full tails: "Through, 5 tails" or
 * "Mitered half-blind, 1 tail".
 */
export function designName(design: Design): string {
  return `${JOINT_LABELS[design.joint.type]}, ${plural(fullTails(design), "tail")}`;
}
