import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { Evaluation } from "../../core/evaluate";
import type { Edge } from "../../core/joint/joint";
import type { EdgeMiteredJoint } from "../../core/joint/joint";
import type { MiteredHalfBlindJoint } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import { jointEndQuestion } from "../../core/questions/jointQuestions";
import { miterStyleQuestion } from "../../core/questions/jointQuestions";
import { miterWidthQuestion } from "../../core/questions/jointQuestions";
import { miteredCornersQuestion } from "../../core/questions/jointQuestions";
import type { DesignFieldsProps } from "./designFieldsProps";
import { ChoiceField } from "./QuestionField";
import { NumberQuestionField } from "./QuestionField";

const EDGES: ReadonlyArray<Edge> = ["top", "bottom"];

interface MiterProps {
  readonly edge: Edge;
  readonly joint: EdgeMiteredJoint;
  readonly design: Design;
  readonly evaluation: Evaluation;
  readonly onChange: (design: Design) => void;
}

function MiterWidth({ edge, joint, design, evaluation, onChange }: MiterProps): JSX.Element | null {
  const question = miterWidthQuestion(design, joint, edge);
  if (question === undefined) {
    return null;
  }
  return (
    <NumberQuestionField
      question={question}
      units={design.units}
      evaluation={evaluation}
      onChange={onChange}
    />
  );
}

function CheckedMiter(props: MiterProps & { readonly suggestion: number }): JSX.Element {
  const { edge, joint, design, suggestion, onChange } = props;
  return (
    <div className="miter">
      <label className="dtaw-check">
        <input
          type="checkbox"
          checked={joint[edge] !== undefined}
          onChange={(ev) => {
            onChange(
              withJoint(design, { ...joint, [edge]: ev.target.checked ? suggestion : undefined }),
            );
          }}
        />
        Miter the {edge} corner
      </label>
      <MiterWidth
        edge={edge}
        joint={joint}
        design={design}
        evaluation={props.evaluation}
        onChange={onChange}
      />
    </div>
  );
}

interface EdgeProps<J> {
  readonly joint: J;
  readonly design: Design;
  readonly suggestions: Suggestions;
  readonly evaluation: Evaluation;
  readonly onChange: DesignFieldsProps["onChange"];
}

/**
 * How a mitered joint's corners are chosen: a check box for each corner, or one choice of Bottom,
 * Top or Both.
 */
export type MiterChoice = "checkBoxes" | "corners";

/**
 * A mitered joint's miters, each sized on its own and chosen by its {@link MiterChoice}, and
 * whether a half pin or a half tail sits beside them.
 */
export function MiteredEdges({
  joint,
  design,
  suggestions,
  evaluation,
  choice,
  onChange,
}: EdgeProps<MiteredJoint> & { readonly choice: MiterChoice }): JSX.Element {
  return (
    <>
      {choice === "corners" && (
        <ChoiceField
          question={miteredCornersQuestion(design, joint, suggestions)}
          onChange={onChange}
        />
      )}
      {EDGES.map((edge) =>
        choice === "corners" ? (
          <div key={edge} className="miter">
            <MiterWidth
              edge={edge}
              joint={joint}
              design={design}
              evaluation={evaluation}
              onChange={onChange}
            />
          </div>
        ) : (
          <CheckedMiter
            key={edge}
            edge={edge}
            joint={joint}
            design={design}
            suggestion={suggestions.miter[edge]}
            evaluation={evaluation}
            onChange={onChange}
          />
        ),
      )}
      <ChoiceField question={miterStyleQuestion(design, joint)} onChange={onChange} />
    </>
  );
}

/**
 * A mitered half-blind joint's two ends, each a butt end, a half-pin miter or a half-tail miter
 * with its width.
 */
export function HalfBlindEnds({
  joint,
  design,
  suggestions,
  evaluation,
  onChange,
}: EdgeProps<MiteredHalfBlindJoint>): JSX.Element {
  return (
    <>
      {EDGES.map((edge) => (
        <div key={edge} className="miter">
          <ChoiceField
            question={jointEndQuestion(design, joint, edge, suggestions)}
            onChange={onChange}
          />
          <div className="miter">
            <MiterWidth
              edge={edge}
              joint={joint}
              design={design}
              evaluation={evaluation}
              onChange={onChange}
            />
          </div>
        </div>
      ))}
    </>
  );
}
