import type { JSX } from "react";
import { screenQuestions } from "../../core/wizard/wizardScreens";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { QuestionField } from "../controls/QuestionField";

/**
 * The wizard's second screen: units, width, each board's thickness and wood, and the slope. A
 * joint with a miter takes one thickness for both boards.
 */
export function SizeScreen({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <>
      {screenQuestions("size", design, suggestions).map((question) => (
        <QuestionField
          key={question.label}
          question={question}
          units={design.units}
          evaluation={evaluation}
          onChange={onChange}
        />
      ))}
    </>
  );
}
