import type { Design } from "../design/design";
import type { Suggestions } from "../design/suggestions";
import { halfTails } from "../joint/halfTails";
import { withPinWidth } from "../layout/customLayout";
import { withTailAdded } from "../layout/customLayout";
import { withTailRemoved } from "../layout/customLayout";
import { withTailWeight } from "../layout/customLayout";
import type { CustomLayout } from "../layout/layout";
import type { DesignAction } from "./question";
import type { NumberQuestion } from "./question";

/** A list of a custom layout's questions under its heading. */
export interface QuestionList {
  readonly heading: string;
  readonly questions: ReadonlyArray<NumberQuestion>;
}

/**
 * A custom layout's questions: every pin's width, then every tail's weight, half tails included,
 * then adding a tail at the top or taking one away.
 */
export interface CustomQuestions {
  readonly pins: QuestionList;
  readonly weights: QuestionList;
  readonly actions: ReadonlyArray<DesignAction>;
}

function label(
  name: string,
  index: number,
  last: number,
  atBottom: boolean,
  atTop: boolean,
): string {
  if (index === 0 && atBottom) {
    return `${name} 1, bottom edge`;
  }
  return index === last && atTop ? `${name} ${index + 1}, top edge` : `${name} ${index + 1}`;
}

/**
 * The questions of the design's custom layout: each pin's width at the baseline, named by its
 * place from the bottom edge, and each tail's weight, following its suggestion until it is
 * answered, with a tail added at the top or the top full tail taken away, keeping at least one.
 */
export function customQuestions(
  design: Design,
  layout: CustomLayout,
  suggestions: Suggestions,
): CustomQuestions {
  const put = (next: CustomLayout): Design => ({ ...design, layout: next });
  const ends = halfTails(design.joint);
  const last = layout.pinWidths.length - 1;
  const suggested = suggestions.tailWeights;
  const lastTail = suggested.length - 1;
  return {
    pins: {
      heading: "Pin widths at the baseline",
      questions: layout.pinWidths.map((width, index) => ({
        kind: "number",
        label: label("Pin", index, last, !ends.bottom, !ends.top),
        quantity: "pinWidth",
        value: width,
        suggested: undefined,
        fields: [`layout.pin_widths.${index}`],
        answer: (value) => put(withPinWidth(layout, index, value)),
      })),
    },
    weights: {
      heading: "Tail weights, bottom to top",
      questions: suggested.map((suggestion, index) => ({
        kind: "number",
        label: label("Tail", index, lastTail, ends.bottom, ends.top),
        quantity: "tailWeight",
        value: layout.tailWeights?.[index],
        suggested: {
          suggestion,
          reset: put(withTailWeight(layout, index, undefined, suggested)),
        },
        fields: [`layout.tail_weights.${index}`],
        answer: (value) => put(withTailWeight(layout, index, value, suggested)),
      })),
    },
    actions: [
      {
        kind: "action",
        label: "Add a tail",
        enabled: true,
        act: () => put(withTailAdded(layout, suggestions.pinWidth, suggestions.tailWeight, ends)),
      },
      {
        kind: "action",
        label: "Remove a tail",
        enabled: layout.pinWidths.length > 2,
        act: () => put(withTailRemoved(layout, ends)),
      },
    ],
  };
}
