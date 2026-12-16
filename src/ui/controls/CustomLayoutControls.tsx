import type { JSX } from "react";
import type { CustomLayout } from "../../core/layout/layout";
import { problemAt } from "../../core/problem";
import { customQuestions } from "../../core/questions/customQuestions";
import type { DesignFieldsProps } from "./designFieldsProps";
import { ActionButton } from "./QuestionField";
import { NumberQuestionField } from "./QuestionField";
import { ProblemText } from "../ProblemText";

/**
 * Every pin's width and every tail's weight of a custom layout, half tails included, with tails
 * added at the top.
 */
export function CustomLayoutControls({
  design,
  layout,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps & { readonly layout: CustomLayout }): JSX.Element {
  const { pins, weights, actions } = customQuestions(design, layout, suggestions);
  return (
    <div className="custom">
      <h3 className="subheading">{pins.heading}</h3>
      {pins.questions.map((question, index) => (
        <NumberQuestionField
          key={`pin-${index}`}
          question={question}
          units={design.units}
          evaluation={evaluation}
          onChange={onChange}
        />
      ))}
      <ProblemText text={problemAt(evaluation, "layout.pin_widths")} />
      <h3 className="subheading">{weights.heading}</h3>
      {weights.questions.map((question, index) => (
        <NumberQuestionField
          key={`weight-${index}`}
          question={question}
          units={design.units}
          evaluation={evaluation}
          onChange={onChange}
        />
      ))}
      <ProblemText text={problemAt(evaluation, "layout.tail_weights")} />
      <div className="actions">
        {actions.map((action) => (
          <ActionButton key={action.label} action={action} onChange={onChange} />
        ))}
      </div>
    </div>
  );
}
