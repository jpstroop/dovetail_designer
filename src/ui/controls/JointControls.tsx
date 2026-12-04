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
import { problemAt } from "../problem";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";

const JOINTS: ReadonlyArray<Segment<JointType>> = [
  { value: "through", label: "Through" },
  { value: "half_blind", label: "Half-blind" },
  { value: "mitered", label: "Mitered" },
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

/**
 * The joint's type and the sizes that type takes: a lap, or the miters and whether a half pin or
 * a half tail sits beside them.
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
    <section className="group" aria-labelledby="joint-heading">
      <h2 id="joint-heading" className="heading">
        Joint
      </h2>
      <Segmented
        label="Joint type"
        options={JOINTS}
        value={joint.type}
        onChange={(type) => {
          setJoint(jointOfType(design, type));
        }}
      />
      {joint.type === "half_blind" && (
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
      {joint.type === "mitered" && (
        <>
          <MiterField
            edge="bottom"
            joint={joint}
            design={design}
            suggestion={suggestions.miterBottom}
            evaluation={evaluation}
            onChange={setJoint}
          />
          <MiterField
            edge="top"
            joint={joint}
            design={design}
            suggestion={suggestions.miterTop}
            evaluation={evaluation}
            onChange={setJoint}
          />
          <Segmented
            label="Miter style"
            options={BESIDE}
            value={joint.miterStyle ?? "half_pin"}
            onChange={(miterStyle) => {
              setJoint({
                ...joint,
                miterStyle: miterStyle === "half_pin" ? undefined : miterStyle,
              });
            }}
          />
        </>
      )}
      {problem !== undefined && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
    </section>
  );
}
