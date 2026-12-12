import type { Design } from "../design/design";
import { layoutOfType } from "../design/designOfType";
import type { Suggestions } from "../design/suggestions";
import { endPinsApply } from "../joint/halfTails";
import { evenOnly } from "../joint/joint";
import type { EndPins } from "../layout/layout";
import type { LayoutType } from "../layout/layout";
import type { SpacedLayout } from "../layout/layout";
import { END_PINS } from "../layout/layout";
import { LAYOUT_TYPES } from "../layout/layout";
import { customQuestions } from "./customQuestions";
import type { ChoiceQuestion } from "./question";
import type { NumberQuestion } from "./question";
import type { Question } from "./question";
import { spacedQuestions } from "./spacedQuestions";

/** Each layout type's label, as the controls show it. */
export const LAYOUT_LABELS: Readonly<Record<LayoutType, string>> = {
  even: "Even",
  graduated: "Graduated",
  random: "Random",
  custom: "Custom",
};

const END_PIN_LABELS: Readonly<Record<EndPins, string>> = {
  half: "Half",
  full: "Full",
  custom: "Custom",
};

/**
 * The layout type, a custom layout starting from its suggested pins; nothing for a joint that
 * takes only the even layout.
 */
export function layoutTypeQuestion(design: Design): ChoiceQuestion<LayoutType> | undefined {
  if (evenOnly(design.joint)) {
    return undefined;
  }
  return {
    kind: "choice",
    label: "Layout type",
    chosen: design.layout.type,
    choices: LAYOUT_TYPES.map((type) => ({
      value: type,
      label: LAYOUT_LABELS[type],
      detail: undefined,
      choose: () => ({ ...design, layout: layoutOfType(design, type) }),
    })),
  };
}

/**
 * A spaced layout's end pins: half or all of an interior pin, or a width given, starting at the
 * width the choice had, with that width asked only for custom end pins. Nothing for a joint whose
 * edges end in half tails or full pins.
 */
export function endPinQuestions(
  design: Design,
  layout: SpacedLayout,
  suggestions: Suggestions,
): ReadonlyArray<ChoiceQuestion<EndPins> | NumberQuestion> {
  if (!endPinsApply(design.joint)) {
    return [];
  }
  const put = (next: SpacedLayout): Design => ({ ...design, layout: next });
  const choice: ChoiceQuestion<EndPins> = {
    kind: "choice",
    label: "End pins",
    chosen: layout.endPins ?? suggestions.endPins,
    choices: END_PINS.map((endPins) => ({
      value: endPins,
      label: END_PIN_LABELS[endPins],
      detail: undefined,
      choose: () =>
        put(
          endPins === "custom"
            ? { ...layout, endPins, endPinWidth: suggestions.endPinWidth }
            : {
                ...layout,
                endPins: endPins === suggestions.endPins ? undefined : endPins,
                endPinWidth: undefined,
              },
        ),
    })),
  };
  if (layout.endPins !== "custom") {
    return [choice];
  }
  return [
    choice,
    {
      kind: "number",
      label: "End pin width at baseline",
      quantity: "pinWidth",
      value: layout.endPinWidth,
      suggested: undefined,
      fields: ["layout.end_pin_width"],
      answer: (endPinWidth) => put({ ...layout, endPinWidth }),
    },
  ];
}

/**
 * The layout questions, in order: the layout type, unless the joint takes only the even layout,
 * then a custom layout's pins, tail weights and actions, or a spaced layout's questions, each with
 * any action beside it and any check box after it, and its end pins.
 */
export function layoutQuestions(design: Design, suggestions: Suggestions): ReadonlyArray<Question> {
  const { layout } = design;
  const type = layoutTypeQuestion(design);
  const typed = type === undefined ? [] : [type];
  if (layout.type === "custom") {
    const { pins, weights, actions } = customQuestions(design, layout, suggestions);
    return [...typed, ...pins.questions, ...weights.questions, ...actions];
  }
  return [
    ...typed,
    ...spacedQuestions(design, layout, suggestions).flatMap(
      ({ question, action, check }): ReadonlyArray<Question> => [
        question,
        ...(action === undefined ? [] : [action]),
        ...(check === undefined ? [] : [check]),
      ],
    ),
    ...endPinQuestions(design, layout, suggestions),
  ];
}
