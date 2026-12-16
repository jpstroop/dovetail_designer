import { attempt } from "dtaw-common/core";
import { capitalize } from "../capitalize";
import type { Design } from "../design/design";
import { evaluate } from "../evaluate";
import { ParseError } from "../parseError";
import type { NumberQuestion } from "../questions/question";
import { questionProblem } from "../questions/question";
import { readQuantity } from "../questions/quantity";
import type { Units } from "../units/length";

/** An answer taken, with the design it makes, or refused, with why, as the app says it. */
export type Answer =
  | { readonly kind: "taken"; readonly design: Design }
  | { readonly kind: "refused"; readonly message: string };

function kept(question: NumberQuestion): Design | undefined {
  if (question.value !== undefined) {
    return question.answer(question.value);
  }
  return question.suggested?.reset;
}

function answered(question: NumberQuestion, text: string, units: Units): Design | ParseError {
  const unchanged = text.trim() === "" ? kept(question) : undefined;
  if (unchanged !== undefined) {
    return unchanged;
  }
  const read = attempt(() => readQuantity(question.quantity, text, units), ParseError);
  return read instanceof ParseError ? read : question.answer(read);
}

/**
 * Answers a number question with typed text, checked as the app checks it. Empty text keeps what
 * the question shows: its value, or its suggestion while it follows one. Text that can't be read
 * is refused with what to enter, and an answer that leaves the design failing at one of the
 * question's fields is refused with the problem the app shows beside the field.
 */
export function answerNumber(question: NumberQuestion, text: string, units: Units): Answer {
  const design = answered(question, text, units);
  if (design instanceof ParseError) {
    return { kind: "refused", message: capitalize(design.message) };
  }
  const problem = questionProblem(question, evaluate(design));
  return problem === undefined ? { kind: "taken", design } : { kind: "refused", message: problem };
}
