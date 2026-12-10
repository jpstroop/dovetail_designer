import type { HalfTails } from "../../core/joint/halfTails";
import type { CustomLayout } from "../../core/layout/layout";

/** A custom layout with one pin's width changed. */
export function withPinWidth(layout: CustomLayout, index: number, width: number): CustomLayout {
  return { ...layout, pinWidths: layout.pinWidths.map((old, at) => (at === index ? width : old)) };
}

/**
 * A custom layout with one tail's weight changed, or put back to its suggested weight when
 * `weight` is undefined. `suggested` holds every tail's suggested weight, half tails included;
 * weights that are all their suggestions are left out.
 */
export function withTailWeight(
  layout: CustomLayout,
  index: number,
  weight: number | undefined,
  suggested: ReadonlyArray<number>,
): CustomLayout {
  const weights = layout.tailWeights ?? suggested;
  const next = weights.map((old, at) => (at === index ? (weight ?? suggested[at] ?? old) : old));
  return {
    ...layout,
    tailWeights: next.every((item, at) => item === suggested[at]) ? undefined : next,
  };
}

/**
 * A custom layout with one more full tail at the top, below any top half tail, and a pin of the
 * given width below it.
 */
export function withTailAdded(
  layout: CustomLayout,
  pinWidth: number,
  weight: number,
  ends: HalfTails,
): CustomLayout {
  const { pinWidths, tailWeights } = layout;
  const insert = (weights: ReadonlyArray<number>): ReadonlyArray<number> => {
    const at = weights.length - Number(ends.top);
    return [...weights.slice(0, at), weight, ...weights.slice(at)];
  };
  return {
    ...layout,
    pinWidths: [...pinWidths.slice(0, -1), pinWidth, ...pinWidths.slice(-1)],
    tailWeights: tailWeights === undefined ? undefined : insert(tailWeights),
  };
}

/**
 * A custom layout without its top full tail and the pin below it; any half tails and a single
 * full tail stay.
 */
export function withTailRemoved(layout: CustomLayout, ends: HalfTails): CustomLayout {
  const { pinWidths, tailWeights } = layout;
  if (pinWidths.length <= 2) {
    return layout;
  }
  return {
    ...layout,
    pinWidths: [...pinWidths.slice(0, -2), ...pinWidths.slice(-1)],
    tailWeights: tailWeights?.filter(
      (_, index, all) => index !== all.length - 1 - Number(ends.top),
    ),
  };
}
