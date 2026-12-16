import type { JSX } from "react";
import type { SpacedLayout } from "../../core/layout/layout";
import { endPinQuestions } from "../../core/questions/layoutQuestions";
import type { DesignFieldsProps } from "./designFieldsProps";
import { QuestionField } from "./QuestionField";

/**
 * A spaced layout's end pins: half or all of an interior pin, or a width given, with the width
 * shown only for custom end pins and starting at the width the choice had. Nothing for a joint
 * whose edges end in half tails or full pins.
 */
export function EndPinsFields({
  design,
  layout,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps & { readonly layout: SpacedLayout }): JSX.Element {
  return (
    <>
      {endPinQuestions(design, layout, suggestions).map((question) => (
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
