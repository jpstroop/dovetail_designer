import { halfTails } from "../joint/halfTails";
import type { Joint } from "../joint/joint";
import { withHalfTailWeights } from "../layout/layoutPlan";
import type { Design } from "./design";

function proudCleared(design: Design, joint: Joint): Design {
  if (joint.type !== "mitered_half_blind") return { ...design, joint };
  return { ...design, joint, proud: undefined, chamfer: undefined };
}

/**
 * A design with another joint. A custom layout's tail weights keep their full tails' weights and
 * follow the joint's half tails: a half tail's weight goes when its half tail does, and a new half
 * tail gets half the weight of the tail beside it. A mitered half-blind joint, where nothing
 * stands proud, clears the proud and the chamfer.
 */
export function withJoint(design: Design, joint: Joint): Design {
  const next = proudCleared(design, joint);
  const { layout } = design;
  if (layout.type !== "custom" || layout.tailWeights === undefined) return next;
  const from = halfTails(design.joint);
  const weights = layout.tailWeights;
  const full = weights.slice(Number(from.bottom), weights.length - Number(from.top));
  return {
    ...next,
    layout: { ...layout, tailWeights: withHalfTailWeights(full, halfTails(joint)) },
  };
}
