import { capitalize } from "../capitalize";
import type { Design } from "../design/design";
import type { Suggestions } from "../design/suggestions";
import type { Evaluation } from "../evaluate";
import { jointQuestions } from "../questions/jointQuestions";
import { jointTypeQuestion } from "../questions/jointQuestions";
import { layoutQuestions } from "../questions/layoutQuestions";
import type { Question } from "../questions/question";
import { proudQuestions } from "../questions/sizeQuestions";
import { sizeQuestions } from "../questions/sizeQuestions";
import { unitsQuestion } from "../questions/sizeQuestions";
import type { WizardScreen } from "./wizardState";
import { SCREEN_TITLES } from "./wizardState";
import { WIZARD_SCREENS } from "./wizardState";

/** The wizard's title. */
export const WIZARD_TITLE = "New design";

/** The note the wizard opens with. */
export const WIZARD_NOTE =
  "Note: this dialog will help you get started. Everything can be changed later.";

/** The label of the name the last screen asks for. */
export const NAME_LABEL = "Name";

/** A screen's heading, such as `Step 1 of 4: Joint`. */
export function screenHeading(screen: WizardScreen): string {
  const number = WIZARD_SCREENS.indexOf(screen) + 1;
  return `Step ${number} of ${WIZARD_SCREENS.length}: ${SCREEN_TITLES[screen]}`;
}

/**
 * The questions a screen asks of a design as it stands, in order, each starting from its
 * suggestion: the units, the joint type, its sizes, and how far it stands proud with a chamfer when
 * it does; the width, boards and slope; or the layout's type and fields. The name screen asks only
 * for the name.
 */
export function screenQuestions(
  screen: WizardScreen,
  design: Design,
  suggestions: Suggestions,
): ReadonlyArray<Question> {
  switch (screen) {
    case "joint":
      return [
        unitsQuestion(design),
        jointTypeQuestion(design),
        ...jointQuestions(design, suggestions),
        ...proudQuestions(design, suggestions, "needsProud"),
      ];
    case "size":
      return sizeQuestions(design, suggestions);
    case "layout":
      return layoutQuestions(design, suggestions);
    case "name":
      return [];
  }
}

/**
 * Whether the wizard can go on from a screen: from the layout only once the design works, and
 * from the name only with a name given; from the others always.
 */
export function canGoOn(screen: WizardScreen, evaluation: Evaluation, name: string): boolean {
  switch (screen) {
    case "joint":
    case "size":
      return true;
    case "layout":
      return evaluation.kind === "fitted";
    case "name":
      return name.trim() !== "";
  }
}

/** Why the layout screen can't go on yet, while the design doesn't work. */
export function layoutProblem(evaluation: Evaluation): string | undefined {
  if (evaluation.kind === "fitted") {
    return undefined;
  }
  return `This design doesn’t work yet: ${capitalize(evaluation.message)}.`;
}
