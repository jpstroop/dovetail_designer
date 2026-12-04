import { halfTails } from "../joint/halfTails";
import type { Joint } from "../joint/joint";
import { withHalfTailWeights } from "../layout/layoutPlan";
import type { Design } from "./design";

/**
 * A design with another joint. A custom layout's tail weights keep their full tails' weights and
 * follow the joint's half tails: a half tail's weight goes when its half tail does, and a new half
 * tail gets half the weight of the tail beside it.
 */
export function withJoint(design: Design, joint: Joint): Design {
  const { layout } = design;
  if (layout.type !== "custom" || layout.tailWeights === undefined) return { ...design, joint };
  const from = halfTails(design.joint);
  const weights = layout.tailWeights;
  const full = weights.slice(Number(from.bottom), weights.length - Number(from.top));
  return {
    ...design,
    joint,
    layout: { ...layout, tailWeights: withHalfTailWeights(full, halfTails(joint)) },
  };
}
