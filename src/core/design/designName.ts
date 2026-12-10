import { JOINT_LABELS } from "../joint/joint";
import type { Design } from "./design";
import { suggestions } from "./suggestions";

/** How many full tails a design has: those set, a custom layout's, or the suggested count. */
export function tailCount(design: Design): number {
  const { layout } = design;
  if (layout.type === "custom") {
    return layout.pinWidths.length - 1;
  }
  return layout.tails ?? suggestions(design).tails;
}

/**
 * A name for a new design, after its joint and its full tails: "Through, 5 tails" or
 * "Mitered half-blind, 1 tail".
 */
export function designName(design: Design): string {
  const tails = tailCount(design);
  return `${JOINT_LABELS[design.joint.type]}, ${tails} ${tails === 1 ? "tail" : "tails"}`;
}
