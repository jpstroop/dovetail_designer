import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import { jointOfType } from "../../core/design/suggestions";
import { withJoint } from "../../core/design/withJoint";
import type { Evaluation } from "../../core/evaluate";
import type { MiterStyle } from "../../core/joint/joint";
import type { Joint } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { MiteredHalfBlindJoint } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import { defaultMiterStyle } from "../../core/joint/joint";
import { miterStyleOf } from "../../core/joint/joint";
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
  { value: "mitered_half_blind", label: "Mitered half-blind" },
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

function BandFields({
  joint,
  design,
  suggestions,
  evaluation,
  onChange,
}: {
  readonly joint: MiteredHalfBlindJoint;
  readonly design: Design;
  readonly suggestions: Suggestions;
  readonly evaluation: Evaluation;
  readonly onChange: (joint: Joint) => void;
}): JSX.Element {
  const edges: ReadonlyArray<readonly [Edge, string, number]> = [
    ["bottom", "Bottom miter", suggestions.miterBottom],
    ["top", "Top miter", suggestions.miterTop],
  ];
  return (
    <>
      {edges.map(([edge, label, suggestion]) => (
        <NumberField
          key={edge}
          id={`miter-${edge}`}
          label={label}
          scale={lengthScale(design.units, SLIDERS.miter)}
          value={joint[edge]}
          optional={{
            suggestion,
            onReset: () => {
              onChange({ ...joint, [edge]: undefined });
            },
          }}
          onChange={(width) => {
            onChange({ ...joint, [edge]: width });
          }}
          problem={problemAt(evaluation, `joint.${edge}`)}
        />
      ))}
    </>
  );
}

function StyleField({
  joint,
  onChange,
}: {
  readonly joint: MiteredJoint | MiteredHalfBlindJoint;
  readonly onChange: (joint: Joint) => void;
}): JSX.Element {
  return (
    <Segmented
      label="Miter style"
      options={BESIDE}
      value={miterStyleOf(joint)}
      onChange={(style) => {
        const miterStyle = style === defaultMiterStyle(joint.type) ? undefined : style;
        if (joint.type === "mitered") onChange({ ...joint, miterStyle });
        else onChange({ type: joint.type, miterStyle });
      }}
    />
  );
}

/**
 * The joint's type and the sizes that type takes: a lap, or the miters and whether a half pin or
 * a half tail sits beside them. A mitered half-blind joint's miter bands, with half pins, follow
 * their suggestions until set.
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
          <StyleField joint={joint} onChange={setJoint} />
        </>
      )}
      {joint.type === "mitered_half_blind" && (
        <>
          <StyleField joint={joint} onChange={setJoint} />
          {miterStyleOf(joint) === "half_pin" && (
            <BandFields
              joint={joint}
              design={design}
              suggestions={suggestions}
              evaluation={evaluation}
              onChange={setJoint}
            />
          )}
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
