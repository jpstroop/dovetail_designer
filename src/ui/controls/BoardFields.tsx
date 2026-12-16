import type { JSX } from "react";
import type { BoardRole } from "../../core/design/design";
import { thicknessQuestion } from "../../core/questions/sizeQuestions";
import { woodQuestion } from "../../core/questions/sizeQuestions";
import type { DesignFieldsProps } from "./designFieldsProps";
import { NumberQuestionField } from "./QuestionField";
import { WoodField } from "./QuestionField";

/** One board's fields: its thickness and its wood, with a color of its own. */
export function BoardFields({
  role,
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps & { readonly role: BoardRole }): JSX.Element {
  return (
    <>
      <NumberQuestionField
        question={thicknessQuestion(design, suggestions, role)}
        units={design.units}
        evaluation={evaluation}
        onChange={onChange}
      />
      <WoodField question={woodQuestion(design, suggestions, role)} onChange={onChange} />
    </>
  );
}
