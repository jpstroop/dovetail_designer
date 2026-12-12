import type { Design } from "../../src/core/design/design";
import type { Suggestions } from "../../src/core/design/suggestions";
import { suggestions } from "../../src/core/design/suggestions";
import { evaluate } from "../../src/core/evaluate";
import type { Question } from "../../src/core/questions/question";

/** A design's suggestions, as the app offers them. */
export function offered(design: Design): Suggestions {
  return suggestions(design, evaluate(design));
}

/** Each question's label, an action's in brackets. */
export function labelsOf(questions: ReadonlyArray<Question>): ReadonlyArray<string> {
  return questions.map((question) =>
    question.kind === "action" ? `[${question.label}]` : question.label,
  );
}
