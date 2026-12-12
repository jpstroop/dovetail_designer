import type { JSX } from "react";
import type { SpacedLayout } from "../../core/layout/layout";
import { failsWithin } from "../../core/problem";
import { problemAt } from "../../core/problem";
import { layoutTypeQuestion } from "../../core/questions/layoutQuestions";
import type { SpacedQuestion } from "../../core/questions/spacedQuestions";
import { spacedQuestions } from "../../core/questions/spacedQuestions";
import { FoldingSection } from "../FoldingSection";
import { CustomLayoutControls } from "./CustomLayoutControls";
import type { DesignFieldsProps } from "./designFieldsProps";
import { EndPinsFields } from "./EndPinsFields";
import { ActionButton } from "./QuestionField";
import type { QuestionFieldProps } from "./QuestionField";
import { CheckField } from "./QuestionField";
import { ChoiceField } from "./QuestionField";
import { NumberQuestionField } from "./QuestionField";
import { ProblemText } from "../ProblemText";

function LayoutField({
  spaced,
  units,
  evaluation,
  onChange,
}: QuestionFieldProps & { readonly spaced: SpacedQuestion }): JSX.Element {
  const { question, action, check } = spaced;
  const shown = (
    <NumberQuestionField
      question={question}
      units={units}
      evaluation={evaluation}
      onChange={onChange}
    />
  );
  return (
    <>
      {action === undefined ? (
        shown
      ) : (
        <div className="with-action">
          {shown}
          <ActionButton action={action} onChange={onChange} />
        </div>
      )}
      {check !== undefined && <CheckField question={check} onChange={onChange} />}
    </>
  );
}

function SpacedControls({
  design,
  layout,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps & { readonly layout: SpacedLayout }): JSX.Element {
  return (
    <>
      {spacedQuestions(design, layout, suggestions).map((spaced) => (
        <LayoutField
          key={spaced.key}
          spaced={spaced}
          units={design.units}
          evaluation={evaluation}
          onChange={onChange}
        />
      ))}
      <EndPinsFields
        design={design}
        layout={layout}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
    </>
  );
}

/**
 * The layout's type and the fields that type takes; only the even layout's fields for a joint
 * that takes only that. A problem with the layout as a whole shows under them.
 */
export function LayoutFields({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  const { layout } = design;
  const type = layoutTypeQuestion(design);
  return (
    <>
      {type !== undefined && <ChoiceField question={type} onChange={onChange} />}
      {layout.type === "custom" ? (
        <CustomLayoutControls
          design={design}
          layout={layout}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
        />
      ) : (
        <SpacedControls
          key={layout.type}
          design={design}
          layout={layout}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
        />
      )}
      <ProblemText text={problemAt(evaluation, "layout")} />
    </>
  );
}

/** The layout's fields in the controls' Layout section. */
export function LayoutControls({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <FoldingSection title="Layout" failing={failsWithin(evaluation, ["layout"])}>
      <LayoutFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
    </FoldingSection>
  );
}
