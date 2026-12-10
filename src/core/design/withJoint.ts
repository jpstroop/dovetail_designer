import { halfTails } from "../joint/halfTails";
import type { Joint } from "../joint/joint";
import { evenOnly } from "../joint/joint";
import { nothingProud } from "../joint/joint";
import type { Layout } from "../layout/layout";
import { withHalfTailWeights } from "../layout/layoutPlan";
import type { Design } from "./design";

function proudCleared(design: Design, joint: Joint): Design {
  if (!nothingProud(joint)) {
    return { ...design, joint };
  }
  return { ...design, joint, proud: undefined, chamfer: undefined };
}

function tailsOf(layout: Layout): number | undefined {
  return layout.type === "custom" ? layout.pinWidths.length - 1 : layout.tails;
}

/**
 * A design with another joint. A joint that takes only the even layout turns any other layout
 * into an even one, keeping its tail count. A custom layout's tail weights keep their full tails' weights and
 * follow the joint's half tails: a half tail's weight goes when its half tail does, and a new half
 * tail gets its share of the weight of the tail beside it. A mitered half-blind or a secret mitered
 * joint, where nothing stands proud, clears the proud and the chamfer.
 */
export function withJoint(design: Design, joint: Joint): Design {
  const next = proudCleared(design, joint);
  const { layout } = design;
  if (evenOnly(joint) && layout.type !== "even") {
    return { ...next, layout: { type: "even", tails: tailsOf(layout) } };
  }
  if (layout.type !== "custom" || layout.tailWeights === undefined) {
    return next;
  }
  const from = halfTails(design.joint);
  const weights = layout.tailWeights;
  const full = weights.slice(Number(from.bottom), weights.length - Number(from.top));
  return {
    ...next,
    layout: { ...layout, tailWeights: withHalfTailWeights(full, halfTails(joint)) },
  };
}
