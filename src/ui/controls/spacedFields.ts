import type { Suggestions } from "../../core/design/suggestions";
import type { LayoutKey } from "../../core/document/fieldPath";
import type { EvenLayout } from "../../core/layout/layout";
import type { GraduatedLayout } from "../../core/layout/layout";
import type { RandomLayout } from "../../core/layout/layout";
import type { SpacedLayout } from "../../core/layout/layout";
import type { Scale } from "./scales";
import { countScale } from "./scales";
import { numberScale } from "./scales";
import { nextSeed } from "./seed";
import { SLIDERS } from "./sliders";

/** A spaced layout's field that holds one number, which also names the field's id. */
export type SpacedKey = Exclude<LayoutKey, "type" | "end_pin_width" | "same_pins">;

/** A button beside a field that sets the layout another way. */
export interface FieldAction {
  readonly text: string;
  /** The layout the button sets, worked out when it is pressed. */
  readonly next: () => SpacedLayout;
}

/** One numeric field of a spaced layout, bound to the layout shown. */
export interface SpacedField {
  readonly key: SpacedKey;
  readonly label: string;
  /** The field's scale; a length's in the design's units. */
  readonly scale: Scale;
  readonly value: number | undefined;
  readonly suggestion: number;
  /** The layout with the field set to a value, or left out for undefined. */
  readonly next: (value: number | undefined) => SpacedLayout;
  readonly action: FieldAction | undefined;
}

interface FieldSpec<L extends SpacedLayout> {
  readonly key: SpacedKey;
  readonly label: string;
  readonly scale: Scale | "length";
  readonly value: (layout: L) => number | undefined;
  readonly suggestion: (suggestions: Suggestions) => number;
  readonly next: (layout: L, value: number | undefined) => SpacedLayout;
  readonly action?: (layout: L, suggestions: Suggestions) => FieldAction;
}

const TAILS: FieldSpec<SpacedLayout> = {
  key: "tails",
  label: "Tails",
  scale: countScale(SLIDERS.tails),
  value: (layout) => layout.tails,
  suggestion: (suggestions) => suggestions.tails,
  next: (layout, tails) => ({ ...layout, tails }),
};

const PIN_WIDTH: FieldSpec<SpacedLayout> = {
  key: "pin_width",
  label: "Pin width at baseline",
  scale: "length",
  value: (layout) => layout.pinWidth,
  suggestion: (suggestions) => suggestions.pinWidth,
  next: (layout, pinWidth) => ({ ...layout, pinWidth }),
};

const EVEN: ReadonlyArray<FieldSpec<EvenLayout>> = [TAILS, PIN_WIDTH];

const GRADUATED: ReadonlyArray<FieldSpec<GraduatedLayout>> = [
  TAILS,
  PIN_WIDTH,
  {
    key: "ratio",
    label: "Ratio",
    scale: numberScale(SLIDERS.ratio),
    value: (layout) => layout.ratio,
    suggestion: (suggestions) => suggestions.ratio,
    next: (layout, ratio) => ({ ...layout, ratio }),
  },
];

const SEED: FieldSpec<RandomLayout> = {
  key: "seed",
  label: "Seed",
  scale: countScale(SLIDERS.seed),
  value: (layout) => layout.seed,
  suggestion: (suggestions) => suggestions.seed,
  next: (layout, seed) => ({ ...layout, seed }),
  action: (layout, suggestions) => ({
    text: "New seed",
    next: () => ({ ...layout, seed: nextSeed(layout.seed ?? suggestions.seed, Math.random()) }),
  }),
};

const PIN_RANGE: ReadonlyArray<FieldSpec<RandomLayout>> = [
  {
    key: "pin_width_min",
    label: "Narrowest pin at baseline",
    scale: "length",
    value: (layout) => layout.pinWidthMin,
    suggestion: (suggestions) => suggestions.pinWidthMin,
    next: (layout, pinWidthMin) => ({ ...layout, pinWidthMin }),
  },
  {
    key: "pin_width_max",
    label: "Widest pin at baseline",
    scale: "length",
    value: (layout) => layout.pinWidthMax,
    suggestion: (suggestions) => suggestions.pinWidthMax,
    next: (layout, pinWidthMax) => ({ ...layout, pinWidthMax }),
  },
];

const VARIATION: FieldSpec<RandomLayout> = {
  key: "variation",
  label: "Variation",
  scale: numberScale(SLIDERS.variation),
  value: (layout) => layout.variation,
  suggestion: (suggestions) => suggestions.variation,
  next: (layout, variation) => ({ ...layout, variation }),
};

const RANDOM_RANGED: ReadonlyArray<FieldSpec<RandomLayout>> = [
  TAILS,
  SEED,
  ...PIN_RANGE,
  VARIATION,
];

const RANDOM_SAME: ReadonlyArray<FieldSpec<RandomLayout>> = [TAILS, SEED, PIN_WIDTH, VARIATION];

function bound<L extends SpacedLayout>(
  specs: ReadonlyArray<FieldSpec<L>>,
  layout: L,
  length: Scale,
  suggestions: Suggestions,
): ReadonlyArray<SpacedField> {
  return specs.map((spec) => ({
    key: spec.key,
    label: spec.label,
    scale: spec.scale === "length" ? length : spec.scale,
    value: spec.value(layout),
    suggestion: spec.suggestion(suggestions),
    next: (value) => spec.next(layout, value),
    action: spec.action?.(layout, suggestions),
  }));
}

/**
 * The numeric fields of a spaced layout, in the order shown: the tails, then the pin width for an
 * even layout, and the ratio after it for a graduated one, or a random layout's seed, with a
 * button for a new one, its narrowest and widest pins, or its one pin width when its pins are all
 * the same width, and its variation. Lengths take `length`.
 */
export function spacedFields(
  layout: SpacedLayout,
  length: Scale,
  suggestions: Suggestions,
): ReadonlyArray<SpacedField> {
  switch (layout.type) {
    case "even":
      return bound(EVEN, layout, length, suggestions);
    case "graduated":
      return bound(GRADUATED, layout, length, suggestions);
    case "random":
      return bound(
        layout.samePins === false ? RANDOM_RANGED : RANDOM_SAME,
        layout,
        length,
        suggestions,
      );
  }
}
