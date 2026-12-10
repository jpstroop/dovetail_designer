import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import { jointOfType } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { Evaluation } from "../../core/evaluate";
import type { MiterStyle } from "../../core/joint/joint";
import type { Joint } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { Edge } from "../../core/joint/joint";
import type { EdgeMiteredJoint } from "../../core/joint/joint";
import type { JointEnd } from "../../core/joint/joint";
import type { MiteredHalfBlindJoint } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import { JOINT_END_NAMES } from "../../core/joint/joint";
import { JOINT_ENDS } from "../../core/joint/joint";
import { endOf } from "../../core/joint/joint";
import { keptMiterStyle } from "../../core/joint/joint";
import { withEnd } from "../../core/joint/joint";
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

type Corners = "bottom" | "top" | "both";

const CORNERS: ReadonlyArray<Segment<Corners>> = [
  { value: "bottom", label: "Bottom" },
  { value: "top", label: "Top" },
  { value: "both", label: "Both" },
];

const EDGES: ReadonlyArray<Edge> = ["top", "bottom"];

const ENDS: ReadonlyArray<Segment<JointEnd>> = JOINT_ENDS.map((value) => ({
  value,
  label: `${JOINT_END_NAMES[value].charAt(0).toUpperCase()}${JOINT_END_NAMES[value].slice(1)}`,
}));

function cornersOf({ top, bottom }: MiteredJoint): Corners {
  if (top === undefined) {
    return "bottom";
  }
  return bottom === undefined ? "top" : "both";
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
  readonly joint: EdgeMiteredJoint;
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
        onChange({ ...joint, miterStyle: keptMiterStyle(style) });
      }}
    />
  );
}

type EdgeProps<J> = Omit<DesignFieldsProps, "onChange"> & {
  readonly joint: J;
  readonly onChange: (joint: Joint) => void;
};

function MiteredEdges({
  joint,
  design,
  suggestions,
  evaluation,
  corners,
  onChange,
}: EdgeProps<MiteredJoint> & { readonly corners: boolean }): JSX.Element {
  return (
    <>
      {corners && (
        <Segmented
          label="Mitered corners"
          options={CORNERS}
          value={cornersOf(joint)}
          onChange={(choice) => {
            onChange({
              ...joint,
              top: choice === "bottom" ? undefined : (joint.top ?? suggestions.miterTop),
              bottom: choice === "top" ? undefined : (joint.bottom ?? suggestions.miterBottom),
            });
          }}
        />
      )}
      {EDGES.map((edge) => (
        <MiterField
          key={edge}
          edge={edge}
          joint={joint}
          design={design}
          suggestion={edge === "top" ? suggestions.miterTop : suggestions.miterBottom}
          evaluation={evaluation}
          check={!corners}
          onChange={onChange}
        />
      ))}
      <StyleField joint={joint} onChange={onChange} />
    </>
  );
}

function HalfBlindEnds({
  joint,
  design,
  suggestions,
  evaluation,
  onChange,
}: EdgeProps<MiteredHalfBlindJoint>): JSX.Element {
  return (
    <>
      {EDGES.map((edge) => {
        const suggestion = edge === "top" ? suggestions.miterTop : suggestions.miterBottom;
        return (
          <div key={edge} className="miter">
            <Segmented
              label={edge === "top" ? "Top end" : "Bottom end"}
              options={ENDS}
              value={endOf(joint, edge)}
              onChange={(end) => {
                onChange(withEnd(joint, edge, end, suggestion));
              }}
            />
            <MiterField
              edge={edge}
              joint={joint}
              design={design}
              suggestion={suggestion}
              evaluation={evaluation}
              check={false}
              onChange={onChange}
            />
          </div>
        );
      })}
    </>
  );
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
        <MiteredEdges
          joint={joint}
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          corners={corners}
          onChange={setJoint}
        />
      )}
      {joint.type === "mitered_half_blind" && (
        <HalfBlindEnds
          joint={joint}
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={setJoint}
        />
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
