import type { JSX } from "react";
import { jointOfType } from "../../core/design/designOfType";
import { withJoint } from "../../core/design/withJoint";
import type { HalfBlindJoint } from "../../core/joint/joint";
import type { Joint } from "../../core/joint/joint";
import type { SecretMiteredJoint } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import { JOINT_LABELS } from "../../core/joint/joint";
import { JOINT_TYPES } from "../../core/joint/joint";
import { failsWithin } from "../problem";
import { problemAt } from "../problem";
import { ControlSection } from "./ControlSection";
import type { DesignFieldsProps } from "./designFields";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";
import { HalfBlindEnds } from "./MiterFields";
import type { MiterChoice } from "./MiterFields";
import { MiteredEdges } from "./MiterFields";
import { ProblemText } from "../ProblemText";

const JOINTS: ReadonlyArray<Segment<JointType>> = JOINT_TYPES.map((value) => ({
  value,
  label: JOINT_LABELS[value],
}));

function typeFields({
  design,
  suggestions,
  evaluation,
  miters,
  setJoint,
}: Omit<DesignFieldsProps, "onChange"> & {
  readonly miters: MiterChoice;
  readonly setJoint: (joint: Joint) => void;
}): JSX.Element | null {
  const { joint } = design;
  const lapField = (lapped: HalfBlindJoint | SecretMiteredJoint): JSX.Element => (
    <NumberField
      label="Lap"
      scale={lengthScale(design.units, SLIDERS.lap)}
      value={lapped.lap}
      onChange={(lap) => {
        setJoint({ ...lapped, lap });
      }}
      problem={problemAt(evaluation, "joint.lap")}
    />
  );
  switch (joint.type) {
    case "through":
      return null;
    case "half_blind":
      return <>{lapField(joint)}</>;
    case "secret_mitered":
      return (
        <>
          {lapField(joint)}
          <NumberField
            label="Edge to first pin"
            scale={lengthScale(design.units, SLIDERS.miter)}
            value={joint.edge}
            optional={{
              suggestion: suggestions.edge,
              onReset: () => {
                setJoint({ ...joint, edge: undefined });
              },
            }}
            onChange={(edge) => {
              setJoint({ ...joint, edge });
            }}
            problem={problemAt(evaluation, "joint.edge")}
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
          onChange={setJoint}
        />
      );
    case "mitered_half_blind":
      return (
        <HalfBlindEnds
          joint={joint}
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={setJoint}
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
  const problem = problemAt(evaluation, "joint");
  const setJoint = (next: Joint): void => {
    onChange(withJoint(design, next));
  };
  return (
    <>
      {typeFields({ design, suggestions, evaluation, miters, setJoint })}
      <ProblemText text={problem} />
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
    <ControlSection title="Joint" failing={failsWithin(evaluation, ["joint"])}>
      <Segmented
        label="Joint type"
        options={JOINTS}
        value={design.joint.type}
        onChange={(type) => {
          onChange(withJoint(design, jointOfType(design, type)));
        }}
      />
      <JointFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
        miters="checkBoxes"
      />
    </ControlSection>
  );
}
