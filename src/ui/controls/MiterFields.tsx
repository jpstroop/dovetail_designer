import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Evaluation } from "../../core/evaluate";
import type { MiterStyle } from "../../core/joint/joint";
import type { Joint } from "../../core/joint/joint";
import type { Edge } from "../../core/joint/joint";
import type { EdgeMiteredJoint } from "../../core/joint/joint";
import type { JointEnd } from "../../core/joint/joint";
import type { MiteredHalfBlindJoint } from "../../core/joint/joint";
import type { MiteredCorners } from "../../core/joint/joint";
import type { MiteredJoint } from "../../core/joint/joint";
import { JOINT_END_NAMES } from "../../core/joint/joint";
import { JOINT_ENDS } from "../../core/joint/joint";
import { endOf } from "../../core/joint/joint";
import { keptMiterStyle } from "../../core/joint/joint";
import { withEnd } from "../../core/joint/joint";
import { miterStyleOf } from "../../core/joint/joint";
import { miteredCorners } from "../../core/joint/joint";
import { capitalize } from "../capitalize";
import { problemAt } from "../problem";
import type { DesignFieldsProps } from "./designFields";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";

const BESIDE: ReadonlyArray<Segment<MiterStyle>> = [
  { value: "half_pin", label: "Half-pin" },
  { value: "half_tail", label: "Half-tail" },
];

const CORNERS: ReadonlyArray<Segment<MiteredCorners>> = [
  { value: "bottom", label: "Bottom" },
  { value: "top", label: "Top" },
  { value: "both", label: "Both" },
];

const EDGES: ReadonlyArray<Edge> = ["top", "bottom"];

const ENDS: ReadonlyArray<Segment<JointEnd>> = JOINT_ENDS.map((value) => ({
  value,
  label: capitalize(JOINT_END_NAMES[value]),
}));

interface MiterProps {
  readonly edge: Edge;
  readonly joint: EdgeMiteredJoint;
  readonly design: Design;
  readonly evaluation: Evaluation;
  readonly onChange: (joint: Joint) => void;
}

function MiterWidth({ edge, joint, design, evaluation, onChange }: MiterProps): JSX.Element | null {
  const value = joint[edge];
  if (value === undefined) {
    return null;
  }
  return (
    <NumberField
      label={edge === "top" ? "Top miter" : "Bottom miter"}
      scale={lengthScale(design.units, SLIDERS.miter)}
      value={value}
      onChange={(width) => {
        onChange({ ...joint, [edge]: width });
      }}
      problem={problemAt(evaluation, `joint.${edge}`)}
    />
  );
}

function CheckedMiter(props: MiterProps & { readonly suggestion: number }): JSX.Element {
  const { edge, joint, suggestion, onChange } = props;
  return (
    <div className="miter">
      <label className="check">
        <input
          type="checkbox"
          checked={joint[edge] !== undefined}
          onChange={(ev) => {
            onChange({ ...joint, [edge]: ev.target.checked ? suggestion : undefined });
          }}
        />
        Miter the {edge} corner
      </label>
      <MiterWidth
        edge={edge}
        joint={joint}
        design={props.design}
        evaluation={props.evaluation}
        onChange={onChange}
      />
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
        <Segmented
          label="Mitered corners"
          options={CORNERS}
          value={miteredCorners(joint)}
          onChange={(corners) => {
            onChange({
              ...joint,
              top: corners === "bottom" ? undefined : (joint.top ?? suggestions.miter.top),
              bottom: corners === "top" ? undefined : (joint.bottom ?? suggestions.miter.bottom),
            });
          }}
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
      <StyleField joint={joint} onChange={onChange} />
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
      {EDGES.map((edge) => {
        const suggestion = suggestions.miter[edge];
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
        );
      })}
    </>
  );
}
