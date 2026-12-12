import type { Design } from "../design/design";
import type { Suggestions } from "../design/suggestions";
import type { LayoutKey } from "../document/fieldPath";
import type { EvenLayout } from "../layout/layout";
import type { GraduatedLayout } from "../layout/layout";
import type { RandomLayout } from "../layout/layout";
import type { SpacedLayout } from "../layout/layout";
import { nextSeed } from "../layout/seed";
import type { CheckQuestion } from "./question";
import type { DesignAction } from "./question";
import type { NumberQuestion } from "./question";
import type { Quantity } from "./quantity";

/** A spaced layout's field that holds one number, which also names the field's id. */
export type SpacedKey = Exclude<LayoutKey, "type" | "end_pin_width" | "same_pins">;

/**
 * One number question of a spaced layout, with any action offered beside it and any check box
 * asked after it.
 */
export interface SpacedQuestion {
  readonly key: SpacedKey;
  readonly question: NumberQuestion;
  readonly action: DesignAction | undefined;
  readonly check: CheckQuestion | undefined;
}

interface ActionSpec {
  readonly label: string;
  readonly next: (random: number) => SpacedLayout;
}

interface CheckSpec {
  readonly label: string;
  readonly checked: boolean;
  readonly next: (checked: boolean) => SpacedLayout;
}

interface FieldSpec<L extends SpacedLayout> {
  readonly key: SpacedKey;
  readonly label: string;
  readonly quantity: Quantity;
  readonly value: (layout: L) => number | undefined;
  readonly suggestion: (suggestions: Suggestions) => number;
  readonly next: (layout: L, value: number | undefined) => SpacedLayout;
  readonly action?: (layout: L, suggestions: Suggestions) => ActionSpec;
  readonly check?: (layout: L) => CheckSpec;
}

const TAILS: FieldSpec<SpacedLayout> = {
  key: "tails",
  label: "Tails",
  quantity: "tails",
  value: (layout) => layout.tails,
  suggestion: (suggestions) => suggestions.tails,
  next: (layout, tails) => ({ ...layout, tails }),
};

const PIN_WIDTH: FieldSpec<SpacedLayout> = {
  key: "pin_width",
  label: "Pin width at baseline",
  quantity: "pinWidth",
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
    quantity: "ratio",
    value: (layout) => layout.ratio,
    suggestion: (suggestions) => suggestions.ratio,
    next: (layout, ratio) => ({ ...layout, ratio }),
  },
];

const SEED: FieldSpec<RandomLayout> = {
  key: "seed",
  label: "Seed",
  quantity: "seed",
  value: (layout) => layout.seed,
  suggestion: (suggestions) => suggestions.seed,
  next: (layout, seed) => ({ ...layout, seed }),
  action: (layout, suggestions) => ({
    label: "New seed",
    next: (random) => ({ ...layout, seed: nextSeed(layout.seed ?? suggestions.seed, random) }),
  }),
  check: (layout) => ({
    label: "All pins the same width",
    checked: layout.samePins !== false,
    next: (checked) =>
      checked
        ? { ...layout, samePins: undefined, pinWidthMin: undefined, pinWidthMax: undefined }
        : { ...layout, samePins: false, pinWidth: undefined },
  }),
};

const PIN_RANGE: ReadonlyArray<FieldSpec<RandomLayout>> = [
  {
    key: "pin_width_min",
    label: "Narrowest pin at baseline",
    quantity: "pinWidth",
    value: (layout) => layout.pinWidthMin,
    suggestion: (suggestions) => suggestions.pinWidthMin,
    next: (layout, pinWidthMin) => ({ ...layout, pinWidthMin }),
  },
  {
    key: "pin_width_max",
    label: "Widest pin at baseline",
    quantity: "pinWidth",
    value: (layout) => layout.pinWidthMax,
    suggestion: (suggestions) => suggestions.pinWidthMax,
    next: (layout, pinWidthMax) => ({ ...layout, pinWidthMax }),
  },
];

const VARIATION: FieldSpec<RandomLayout> = {
  key: "variation",
  label: "Variation",
  quantity: "variation",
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

function actionOf(spec: ActionSpec, put: (layout: SpacedLayout) => Design): DesignAction {
  return {
    kind: "action",
    label: spec.label,
    enabled: true,
    act: (random) => put(spec.next(random)),
  };
}

function checkOf(spec: CheckSpec, put: (layout: SpacedLayout) => Design): CheckQuestion {
  return {
    kind: "check",
    label: spec.label,
    checked: spec.checked,
    answer: (checked) => put(spec.next(checked)),
  };
}

function bound<L extends SpacedLayout>(
  specs: ReadonlyArray<FieldSpec<L>>,
  design: Design,
  layout: L,
  suggestions: Suggestions,
): ReadonlyArray<SpacedQuestion> {
  const put = (next: SpacedLayout): Design => ({ ...design, layout: next });
  return specs.map((spec) => {
    const action = spec.action?.(layout, suggestions);
    const check = spec.check?.(layout);
    return {
      key: spec.key,
      question: {
        kind: "number",
        label: spec.label,
        quantity: spec.quantity,
        value: spec.value(layout),
        suggested: {
          suggestion: spec.suggestion(suggestions),
          reset: put(spec.next(layout, undefined)),
        },
        fields: [`layout.${spec.key}`],
        answer: (value) => put(spec.next(layout, value)),
      },
      action: action === undefined ? undefined : actionOf(action, put),
      check: check === undefined ? undefined : checkOf(check, put),
    };
  });
}

/**
 * The number questions of the design's spaced layout, in order: the tails, then the pin width
 * for an even layout and the ratio after it for a graduated one, or a random layout's seed, with
 * a new seed offered beside it and whether all its pins are the same width asked after it, then
 * its one pin width, or its narrowest and widest pins, and its variation. Each follows its
 * suggestion until it is answered.
 */
export function spacedQuestions(
  design: Design,
  layout: SpacedLayout,
  suggestions: Suggestions,
): ReadonlyArray<SpacedQuestion> {
  switch (layout.type) {
    case "even":
      return bound(EVEN, design, layout, suggestions);
    case "graduated":
      return bound(GRADUATED, design, layout, suggestions);
    case "random":
      return bound(
        layout.samePins === false ? RANDOM_RANGED : RANDOM_SAME,
        design,
        layout,
        suggestions,
      );
  }
}
