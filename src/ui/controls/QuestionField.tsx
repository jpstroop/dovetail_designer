import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Evaluation } from "../../core/evaluate";
import type { CheckQuestion } from "../../core/questions/question";
import type { ChoiceQuestion } from "../../core/questions/question";
import type { DesignAction } from "../../core/questions/question";
import type { NumberQuestion } from "../../core/questions/question";
import type { Question } from "../../core/questions/question";
import type { WoodQuestion } from "../../core/questions/question";
import { questionProblem } from "../../core/questions/question";
import type { Units } from "../../core/units/length";
import { LabeledSegmented } from "./LabeledSegmented";
import { NumberField } from "./NumberField";
import { scaleOf } from "./scales";
import { SpeciesField } from "./SpeciesField";

/** What a question's field takes: the design's units and evaluation, and a setter. */
export interface QuestionFieldProps {
  readonly units: Units;
  readonly evaluation: Evaluation;
  readonly onChange: (design: Design) => void;
}

/** A number question as a slider and a text field, with its problem from the evaluation. */
export function NumberQuestionField({
  question,
  units,
  evaluation,
  onChange,
}: QuestionFieldProps & { readonly question: NumberQuestion }): JSX.Element {
  const { suggested } = question;
  return (
    <NumberField
      label={question.label}
      scale={scaleOf(question.quantity, units)}
      value={question.value}
      optional={
        suggested === undefined
          ? undefined
          : {
              suggestion: suggested.suggestion,
              onReset: (): void => {
                onChange(suggested.reset);
              },
            }
      }
      onChange={(value) => {
        onChange(question.answer(value));
      }}
      problem={questionProblem(question, evaluation)}
    />
  );
}

/** A choice question as a row of buttons. */
export function ChoiceField({
  question,
  onChange,
}: Pick<QuestionFieldProps, "onChange"> & { readonly question: ChoiceQuestion }): JSX.Element {
  return (
    <LabeledSegmented
      label={question.label}
      choices={question.choices}
      value={question.chosen}
      onChange={(choice) => {
        onChange(choice.choose());
      }}
    />
  );
}

/** A yes or no question as a check box. */
export function CheckField({
  question,
  onChange,
}: Pick<QuestionFieldProps, "onChange"> & { readonly question: CheckQuestion }): JSX.Element {
  return (
    <label className="dtaw-check">
      <input
        type="checkbox"
        checked={question.checked}
        onChange={(ev) => {
          onChange(question.answer(ev.target.checked));
        }}
      />
      {question.label}
    </label>
  );
}

/** A board's wood as a list of woods, with a color of its own. */
export function WoodField({
  question,
  onChange,
}: Pick<QuestionFieldProps, "onChange"> & { readonly question: WoodQuestion }): JSX.Element {
  return (
    <SpeciesField
      label={question.label}
      value={question.value}
      suggestion={question.suggestion}
      onChange={(wood) => {
        onChange(question.answer(wood));
      }}
    />
  );
}

/** An action as a button, disabled while it can't be done. */
export function ActionButton({
  action,
  onChange,
}: Pick<QuestionFieldProps, "onChange"> & { readonly action: DesignAction }): JSX.Element {
  return (
    <button
      type="button"
      className="dtaw-button"
      disabled={!action.enabled}
      onClick={() => {
        onChange(action.act(Math.random()));
      }}
    >
      {action.label}
    </button>
  );
}

/** Any question's field, or an action's button. */
export function QuestionField({
  question,
  units,
  evaluation,
  onChange,
}: QuestionFieldProps & { readonly question: Question }): JSX.Element {
  switch (question.kind) {
    case "number":
      return (
        <NumberQuestionField
          question={question}
          units={units}
          evaluation={evaluation}
          onChange={onChange}
        />
      );
    case "choice":
      return <ChoiceField question={question} onChange={onChange} />;
    case "check":
      return <CheckField question={question} onChange={onChange} />;
    case "wood":
      return <WoodField question={question} onChange={onChange} />;
    case "action":
      return <ActionButton action={question} onChange={onChange} />;
  }
}
