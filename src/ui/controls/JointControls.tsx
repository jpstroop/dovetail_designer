import type { JSX } from "react";
import { jointOfType } from "../../core/design/suggestions";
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
import type { DesignFieldsProps } from "./fieldContext";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";
import { HalfBlindEnds } from "./MiterFields";
import { MiteredEdges } from "./MiterFields";

const JOINTS: ReadonlyArray<Segment<JointType>> = JOINT_TYPES.map((value) => ({
  value,
  label: JOINT_LABELS[value],
}));

function typeFields({
  design,
  suggestions,
  evaluation,
  corners,
  setJoint,
}: Omit<DesignFieldsProps, "onChange"> & {
  readonly corners: boolean;
  readonly setJoint: (joint: Joint) => void;
}): JSX.Element | null {
  const { joint } = design;
  const lapField = (lapped: HalfBlindJoint | SecretMiteredJoint): JSX.Element => (
    <NumberField
      id="lap"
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
            id="secret-edge"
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
          corners={corners}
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
 * edge to its first pin, a mitered joint's miters and whether a half pin or a half tail sits
 * beside them, or a mitered half-blind joint's two ends, each a butt, a half-pin miter or a
 * half-tail miter with its width. A mitered joint's miters are chosen with a check box for each
 * corner, or with `corners`, one choice of Bottom, Top or Both. A problem with the joint as a
 * whole shows under them.
 */
export function JointFields({
  design,
  suggestions,
  evaluation,
  onChange,
  corners = false,
}: DesignFieldsProps & { readonly corners?: boolean | undefined }): JSX.Element {
  const problem = problemAt(evaluation, "joint");
  const setJoint = (next: Joint): void => {
    onChange(withJoint(design, next));
  };
  return (
    <>
      {typeFields({ design, suggestions, evaluation, corners, setJoint })}
      {problem !== undefined && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}

/** The joint's type and its sizes, in the controls' Joint section. */
export function JointControls(props: DesignFieldsProps): JSX.Element {
  const { design, onChange } = props;
  return (
    <ControlSection id="joint" title="Joint" failing={failsWithin(props.evaluation, ["joint"])}>
      <Segmented
        label="Joint type"
        options={JOINTS}
        value={design.joint.type}
        onChange={(type) => {
          onChange(withJoint(design, jointOfType(design, type)));
        }}
      />
      <JointFields {...props} />
    </ControlSection>
  );
}
