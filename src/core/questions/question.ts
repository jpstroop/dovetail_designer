import type { Design } from "../design/design";
import type { FieldPath } from "../document/fieldPath";
import type { Evaluation } from "../evaluate";
import { problemAt } from "../problem";
import type { Quantity } from "./quantity";

/** How a number question that may be left unanswered goes back to following its suggestion. */
export interface Suggested {
  /** What the question follows while unanswered; undefined when there is none to offer. */
  readonly suggestion: number | undefined;
  /** The design with the question unanswered. */
  readonly reset: Design;
}

/** A question answered with a number, such as a length, the slope or a count. */
export interface NumberQuestion {
  readonly kind: "number";
  readonly label: string;
  readonly quantity: Quantity;
  /** The answer given, or the value it starts from; undefined while following its suggestion. */
  readonly value: number | undefined;
  /** For a question that may be left unanswered, its suggestion and how to go back to it. */
  readonly suggested: Suggested | undefined;
  /** The fields of the design a problem with the answer is found at, the first first. */
  readonly fields: ReadonlyArray<FieldPath>;
  /** The design with this answer. */
  readonly answer: (value: number) => Design;
}

/** One answer to a choice question. */
export interface Choice<T extends string = string> {
  readonly value: T;
  readonly label: string;
  /** What the choice means, in a few words, for a choice that needs saying. */
  readonly detail: string | undefined;
  /** The design with this choice made. */
  readonly choose: () => Design;
}

/** A question answered by choosing one of a few answers, such as the joint type. */
export interface ChoiceQuestion<T extends string = string> {
  readonly kind: "choice";
  readonly label: string;
  readonly choices: ReadonlyArray<Choice<T>>;
  /** The value of the choice made, or suggested. */
  readonly chosen: T;
}

/** A question about a board's wood: one of the named woods, or a color of its own. */
export interface WoodQuestion {
  readonly kind: "wood";
  readonly label: string;
  /** The wood given, a name or a `#rrggbb` color; undefined while following the suggestion. */
  readonly value: string | undefined;
  readonly suggestion: string;
  /** The design with this wood, or following the suggestion for undefined. */
  readonly answer: (wood: string | undefined) => Design;
}

/** A question answered yes or no with a check box, such as whether all pins are the same width. */
export interface CheckQuestion {
  readonly kind: "check";
  readonly label: string;
  readonly checked: boolean;
  /** The design with the box checked or not. */
  readonly answer: (checked: boolean) => Design;
}

/** Something to do to the design rather than a question, such as adding a tail. */
export interface DesignAction {
  readonly kind: "action";
  readonly label: string;
  /** Whether it can be done to the design as it stands. */
  readonly enabled: boolean;
  /**
   * The design it makes. `random` is a number from 0 up to 1, for an action that picks at random,
   * such as a new seed; others ignore it.
   */
  readonly act: (random: number) => Design;
}

/** One of the questions asked about a design, or an action beside them. */
export type Question =
  NumberQuestion | ChoiceQuestion | CheckQuestion | WoodQuestion | DesignAction;

/**
 * The problem to show with a number question's answer, when the design fails at one of its
 * fields: the message of the evaluation, made to start a sentence.
 */
export function questionProblem(
  question: NumberQuestion,
  evaluation: Evaluation,
): string | undefined {
  return question.fields
    .map((field) => problemAt(evaluation, field))
    .find((problem) => problem !== undefined);
}
