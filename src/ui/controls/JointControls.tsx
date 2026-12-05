import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import { jointOfType } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { Evaluation } from "../../core/evaluate";
import type { MiterStyle } from "../../core/joint/joint";
import type { Joint } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import { DEFAULT_MITER_STYLE } from "../../core/joint/joint";
import { miterStyleOf } from "../../core/joint/joint";
import { failsWithin } from "../problem";
import { problemAt } from "../problem";
import { ControlSection } from "./ControlSection";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";

const JOINTS: ReadonlyArray<Segment<JointType>> = [
  { value: "through", label: "Through" },
  { value: "half_blind", label: "Half-blind" },
  { value: "mitered", label: "Mitered" },
  { value: "mitered_half_blind", label: "Mitered half-blind" },
  { value: "secret_mitered", label: "Secret mitered" },
];

const BESIDE: ReadonlyArray<Segment<MiterStyle>> = [
  { value: "half_pin", label: "Half-pin" },
  { value: "half_tail", label: "Half-tail" },
];

type Edge = "top" | "bottom";

function MiterField({
  edge,
  joint,
  design,
  suggestion,
  evaluation,
  onChange,
}: {
  readonly edge: Edge;
  readonly joint: MiteredJoint;
  readonly design: Design;
  readonly suggestion: number;
  readonly evaluation: Evaluation;
  readonly onChange: (joint: Joint) => void;
}): JSX.Element {
  const value = joint[edge];
  const label = edge === "top" ? "Top miter" : "Bottom miter";
  const set = (width: number | undefined): void => {
    onChange({ ...joint, [edge]: width });
  };
  return (
    <div className="miter">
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
 * The joint's type and the sizes that type takes: a lap, a secret mitered joint's laps and the
 * distance from each edge to its first pin, or a mitered joint's miters and whether a half pin or a
 * half tail sits beside them.
 */
export function JointControls({
  design,
  suggestions,
  evaluation,
  onChange,
}: {
  readonly design: Design;
  readonly suggestions: Suggestions;
  readonly evaluation: Evaluation;
  readonly onChange: (design: Design) => void;
}): JSX.Element {
  const { joint } = design;
  const problem = problemAt(evaluation, "joint");
  const setJoint = (next: Joint): void => {
    onChange(withJoint(design, next));
  };
  return (
    <ControlSection id="joint" title="Joint" failing={failsWithin(evaluation, ["joint"])}>
      <Segmented
        label="Joint type"
        options={JOINTS}
        value={joint.type}
        onChange={(type) => {
          setJoint(jointOfType(design, type));
        }}
      />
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
          <MiterField
            edge="top"
            joint={joint}
            design={design}
            suggestion={suggestions.miterTop}
            evaluation={evaluation}
            onChange={setJoint}
          />
          <MiterField
            edge="bottom"
            joint={joint}
            design={design}
            suggestion={suggestions.miterBottom}
            evaluation={evaluation}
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
    </ControlSection>
  );
}
