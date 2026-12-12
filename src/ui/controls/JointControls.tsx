import type { JSX } from "react";
import { failsWithin } from "../../core/problem";
import { problemAt } from "../../core/problem";
import { edgeQuestion } from "../../core/questions/jointQuestions";
import { jointTypeQuestion } from "../../core/questions/jointQuestions";
import { lapQuestion } from "../../core/questions/jointQuestions";
import { FoldingSection } from "../FoldingSection";
import type { DesignFieldsProps } from "./designFieldsProps";
import { HalfBlindEnds } from "./MiterFields";
import type { MiterChoice } from "./MiterFields";
import { MiteredEdges } from "./MiterFields";
import { ChoiceField } from "./QuestionField";
import { NumberQuestionField } from "./QuestionField";
import { ProblemText } from "../ProblemText";

function TypeFields({
  design,
  suggestions,
  evaluation,
  onChange,
  miters,
}: DesignFieldsProps & { readonly miters: MiterChoice }): JSX.Element | null {
  const { joint, units } = design;
  switch (joint.type) {
    case "through":
      return null;
    case "half_blind":
      return (
        <NumberQuestionField
          question={lapQuestion(design, joint)}
          units={units}
          evaluation={evaluation}
          onChange={onChange}
        />
      );
    case "secret_mitered":
      return (
        <>
          <NumberQuestionField
            question={lapQuestion(design, joint)}
            units={units}
            evaluation={evaluation}
            onChange={onChange}
          />
          <NumberQuestionField
            question={edgeQuestion(design, joint, suggestions)}
            units={units}
            evaluation={evaluation}
            onChange={onChange}
          />
        </>
      );
    case "mitered":
      return (
        <MiteredEdges
          joint={joint}
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          choice={miters}
          onChange={onChange}
        />
      );
    case "mitered_half_blind":
      return (
        <HalfBlindEnds
          joint={joint}
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
        />
      );
  }
}

/**
 * The sizes a joint's type takes: a lap, a secret mitered joint's laps and the distance from each
 * edge to its first pin, a mitered joint's miters, chosen by `miters`, and whether a half pin or a
 * half tail sits beside them, or a mitered half-blind joint's two ends, each a butt, a half-pin
 * miter or a half-tail miter with its width. A problem with the joint as a whole shows under them.
 */
export function JointFields({
  design,
  suggestions,
  evaluation,
  onChange,
  miters,
}: DesignFieldsProps & { readonly miters: MiterChoice }): JSX.Element {
  return (
    <>
      <TypeFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
        miters={miters}
      />
      <ProblemText text={problemAt(evaluation, "joint")} />
    </>
  );
}

/** The joint's type and its sizes, in the controls' Joint section. */
export function JointControls({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <FoldingSection title="Joint" failing={failsWithin(evaluation, ["joint"])}>
      <ChoiceField question={jointTypeQuestion(design)} onChange={onChange} />
      <JointFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
        miters="checkBoxes"
      />
    </FoldingSection>
  );
}
