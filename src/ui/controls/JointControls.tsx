import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import { jointOfType } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { Evaluation } from "../../core/evaluate";
import type { MiterStyle } from "../../core/joint/joint";
import type { Joint } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import { DEFAULT_MITER_STYLE } from "../../core/joint/joint";
import { JOINT_LABELS } from "../../core/joint/joint";
import { JOINT_TYPES } from "../../core/joint/joint";
import { miterStyleOf } from "../../core/joint/joint";
import { failsWithin } from "../problem";
import { problemAt } from "../problem";
import { ControlSection } from "./ControlSection";
import type { DesignFieldsProps } from "./fieldContext";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";

const JOINTS: ReadonlyArray<Segment<JointType>> = JOINT_TYPES.map((value) => ({
  value,
  label: JOINT_LABELS[value],
}));

const BESIDE: ReadonlyArray<Segment<MiterStyle>> = [
  { value: "half_pin", label: "Half-pin" },
  { value: "half_tail", label: "Half-tail" },
];

type Edge = "top" | "bottom";

type Corners = "bottom" | "top" | "both";

const CORNERS: ReadonlyArray<Segment<Corners>> = [
  { value: "bottom", label: "Bottom" },
  { value: "top", label: "Top" },
  { value: "both", label: "Both" },
];

function cornersOf(joint: MiteredJoint): Corners {
  if (joint.top === undefined) return "bottom";
  return joint.bottom === undefined ? "top" : "both";
}

function MiterField({
  edge,
  joint,
  design,
  suggestion,
  evaluation,
  check,
  onChange,
}: {
  readonly edge: Edge;
  readonly joint: MiteredJoint;
  readonly design: Design;
  readonly suggestion: number;
  readonly evaluation: Evaluation;
  readonly check: boolean;
  readonly onChange: (joint: Joint) => void;
}): JSX.Element {
  const value = joint[edge];
  const label = edge === "top" ? "Top miter" : "Bottom miter";
  const set = (width: number | undefined): void => {
    onChange({ ...joint, [edge]: width });
  };
  return (
    <div className="miter">
      {check && (
        <label className="check">
          <input
            type="checkbox"
            checked={value !== undefined}
            onChange={(ev) => {
              set(ev.target.checked ? suggestion : undefined);
            }}
          />
          Miter the {edge} corner
        </label>
      )}
      {value !== undefined && (
        <NumberField
          id={`miter-${edge}`}
          label={label}
          scale={lengthScale(design.units, SLIDERS.miter)}
          value={value}
          onChange={set}
          problem={problemAt(evaluation, `joint.${edge}`)}
        />
      )}
    </div>
  );
}

function StyleField({
  joint,
  onChange,
}: {
  readonly joint: MiteredJoint;
  readonly onChange: (joint: Joint) => void;
}): JSX.Element {
  return (
    <Segmented
      label="Miter style"
      options={BESIDE}
      value={miterStyleOf(joint)}
      onChange={(style) => {
        onChange({ ...joint, miterStyle: style === DEFAULT_MITER_STYLE ? undefined : style });
      }}
    />
  );
}

/**
 * The sizes a joint's type takes: a lap, a secret mitered joint's laps and the distance from each
 * edge to its first pin, or a mitered joint's miters and whether a half pin or a half tail sits
 * beside them. The miters are chosen with a check box for each corner, or with `corners`, one
 * choice of Bottom, Top or Both. A problem with the joint as a whole shows under them.
 */
export function JointFields({
  design,
  suggestions,
  evaluation,
  onChange,
  corners = false,
}: DesignFieldsProps & { readonly corners?: boolean }): JSX.Element {
  const { joint } = design;
  const problem = problemAt(evaluation, "joint");
  const setJoint = (next: Joint): void => {
    onChange(withJoint(design, next));
  };
  return (
    <>
      {(joint.type === "half_blind" || joint.type === "secret_mitered") && (
        <NumberField
          id="lap"
          label="Lap"
          scale={lengthScale(design.units, SLIDERS.lap)}
          value={joint.lap}
          onChange={(lap) => {
            setJoint({ ...joint, lap });
          }}
          problem={problemAt(evaluation, "joint.lap")}
        />
      )}
      {joint.type === "secret_mitered" && (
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
      )}
      {joint.type === "mitered" && (
        <>
          {corners && (
            <Segmented
              label="Mitered corners"
              options={CORNERS}
              value={cornersOf(joint)}
              onChange={(choice) => {
                setJoint({
                  ...joint,
                  top: choice === "bottom" ? undefined : (joint.top ?? suggestions.miterTop),
                  bottom: choice === "top" ? undefined : (joint.bottom ?? suggestions.miterBottom),
                });
              }}
            />
          )}
          <MiterField
            edge="top"
            joint={joint}
            design={design}
            suggestion={suggestions.miterTop}
            evaluation={evaluation}
            check={!corners}
            onChange={setJoint}
          />
          <MiterField
            edge="bottom"
            joint={joint}
            design={design}
            suggestion={suggestions.miterBottom}
            evaluation={evaluation}
            check={!corners}
            onChange={setJoint}
          />
          <StyleField joint={joint} onChange={setJoint} />
        </>
      )}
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
