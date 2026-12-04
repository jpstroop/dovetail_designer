import type { CustomLayout } from "../../core/layout/layout";

/** A custom layout with one pin's width changed. */
export function withPinWidth(layout: CustomLayout, index: number, width: number): CustomLayout {
  return { ...layout, pinWidths: layout.pinWidths.map((old, at) => (at === index ? width : old)) };
}

/**
 * A custom layout with one tail's weight changed, or put back to the suggested weight when
 * `weight` is undefined. Weights that are all the suggestion are left out.
 */
export function withTailWeight(
  layout: CustomLayout,
  index: number,
  weight: number | undefined,
  suggestion: number,
): CustomLayout {
  const weights = layout.tailWeights ?? layout.pinWidths.slice(1).map(() => suggestion);
  const next = weights.map((old, at) => (at === index ? (weight ?? suggestion) : old));
  return {
    ...layout,
    tailWeights: next.every((item) => item === suggestion) ? undefined : next,
  };
}

/** A custom layout with one more tail at the top, and a pin of the given width below it. */
export function withTailAdded(
  layout: CustomLayout,
  pinWidth: number,
  weight: number,
): CustomLayout {
  const { pinWidths, tailWeights } = layout;
  return {
    ...layout,
    pinWidths: [...pinWidths.slice(0, -1), pinWidth, ...pinWidths.slice(-1)],
    tailWeights: tailWeights === undefined ? undefined : [...tailWeights, weight],
  };
}

/** A custom layout without its top tail and the pin below it; a single tail stays. */
export function withTailRemoved(layout: CustomLayout): CustomLayout {
  const { pinWidths, tailWeights } = layout;
  if (pinWidths.length <= 2) return layout;
  return {
    ...layout,
    pinWidths: [...pinWidths.slice(0, -2), ...pinWidths.slice(-1)],
    tailWeights: tailWeights?.slice(0, -1),
  };
}
