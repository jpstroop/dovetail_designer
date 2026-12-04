import { CONFIG } from "../config";
import type { Layout } from "./layout";
import type { LayoutDefaults } from "./layoutDefaults";
import type { SpacedLayout } from "./layout";
import { endPinWidthOf } from "./layoutDefaults";
import { pinRange } from "./layoutDefaults";
import { pinWidthOf } from "./layoutDefaults";
import { tailCount } from "./layoutDefaults";
import { seededRandom } from "./seededRandom";

/** Pin widths and relative tail sizes, before they are fitted to the board. */
export interface LayoutPlan {
  /** Each pin's width at the baseline, bottom to top, end pins included. */
  readonly pinWidths: ReadonlyArray<number>;
  /** Each tail's relative width at the baseline, bottom to top. */
  readonly tailWeights: ReadonlyArray<number>;
}

function spaced(
  layout: SpacedLayout,
  defaults: LayoutDefaults,
  interior: ReadonlyArray<number>,
  tailWeights: ReadonlyArray<number>,
): LayoutPlan {
  const end = endPinWidthOf(layout, defaults);
  return { pinWidths: [end, ...interior, end], tailWeights };
}

function uniform(
  layout: SpacedLayout,
  defaults: LayoutDefaults,
  tailWeights: ReadonlyArray<number>,
) {
  const interior = Array.from({ length: tailWeights.length - 1 }, () =>
    pinWidthOf(layout, defaults),
  );
  return spaced(layout, defaults, interior, tailWeights);
}

function equal(count: number): ReadonlyArray<number> {
  return Array.from({ length: count }, () => 1);
}

/** The pins and tail weights a layout asks for, with `defaults` filling in what it leaves out. */
export function planLayout(layout: Layout, defaults: LayoutDefaults): LayoutPlan {
  switch (layout.type) {
    case "even":
    case "london":
      return uniform(layout, defaults, equal(tailCount(layout, defaults)));
    case "graduated": {
      const tails = tailCount(layout, defaults);
      const ratio = layout.ratio ?? CONFIG.graduatedRatio;
      const weights = Array.from({ length: tails }, (_, index) => ratio ** (tails - 1 - index));
      return uniform(layout, defaults, weights);
    }
    case "random": {
      const tails = tailCount(layout, defaults);
      const { low, high } = pinRange(layout, defaults);
      const variation = layout.variation ?? CONFIG.randomVariation;
      const next = seededRandom(layout.seed ?? CONFIG.randomSeed);
      const interior = Array.from({ length: tails - 1 }, () => low + (high - low) * next());
      const weights = Array.from({ length: tails }, () => 1 - variation + 2 * variation * next());
      return spaced(layout, defaults, interior, weights);
    }
    case "custom":
      return {
        pinWidths: layout.pinWidths,
        tailWeights: layout.tailWeights ?? equal(layout.pinWidths.length - 1),
      };
  }
}
