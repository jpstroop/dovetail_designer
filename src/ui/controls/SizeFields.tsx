import type { JSX } from "react";
import type { ChamferRule } from "../../core/questions/sizeQuestions";
import { proudQuestions } from "../../core/questions/sizeQuestions";
import { slopeQuestion } from "../../core/questions/sizeQuestions";
import { unitsQuestion } from "../../core/questions/sizeQuestions";
import { widthQuestion } from "../../core/questions/sizeQuestions";
import type { DesignFieldsProps } from "./designFieldsProps";
import { ChoiceField } from "./QuestionField";
import { NumberQuestionField } from "./QuestionField";

/** Inches or millimeters, for reading and showing lengths. */
export function UnitsField({
  design,
  onChange,
}: Pick<DesignFieldsProps, "design" | "onChange">): JSX.Element {
  return <ChoiceField question={unitsQuestion(design)} onChange={onChange} />;
}

/** The joint's width, across the boards. */
export function WidthField({
  design,
  evaluation,
  onChange,
}: Pick<DesignFieldsProps, "design" | "evaluation" | "onChange">): JSX.Element {
  return (
    <NumberQuestionField
      question={widthQuestion(design)}
      units={design.units}
      evaluation={evaluation}
      onChange={onChange}
    />
  );
}

/** The dovetails' slope. */
export function SlopeField({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <NumberQuestionField
      question={slopeQuestion(design, suggestions)}
      units={design.units}
      evaluation={evaluation}
      onChange={onChange}
    />
  );
}

/**
 * How far the pins and tails stand proud, and the chamfer around their ends, for a joint where
 * something can stand proud, the chamfer shown by its {@link ChamferRule}.
 */
export function ProudFields({
  design,
  suggestions,
  evaluation,
  onChange,
  chamferRule,
}: DesignFieldsProps & { readonly chamferRule: ChamferRule }): JSX.Element {
  return (
    <>
      {proudQuestions(design, suggestions, chamferRule).map((question) => (
        <NumberQuestionField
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
