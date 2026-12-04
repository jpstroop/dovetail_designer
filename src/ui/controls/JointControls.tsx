import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import { jointOfType } from "../../core/design/suggestions";
import type { Evaluation } from "../../core/evaluate";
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
  readonly onChange: (design: Design) => void;
}): JSX.Element {
  const value = joint[edge];
  const label = edge === "top" ? "Top miter" : "Bottom miter";
  const set = (width: number | undefined): void => {
    onChange({ ...design, joint: { ...joint, [edge]: width } });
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

/** The joint's type and the sizes that type takes: a lap, or the miters. */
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
          onChange({ ...design, joint: jointOfType(design, type) });
        }}
      />
      {joint.type === "half_blind" && (
        <NumberField
          id="lap"
          label="Lap"
          scale={lengthScale(design.units, SLIDERS.lap)}
          value={joint.lap}
          onChange={(lap) => {
            onChange({ ...design, joint: { ...joint, lap } });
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
            onChange={onChange}
          />
          <MiterField
            edge="top"
            joint={joint}
            design={design}
            suggestion={suggestions.miterTop}
            evaluation={evaluation}
            onChange={onChange}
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
