import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Evaluation } from "../../core/evaluate";
import type { MiterStyle } from "../../core/joint/joint";
import type { Joint } from "../../core/joint/joint";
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
import { miterStyleOf } from "../../core/joint/joint";
import { problemAt } from "../problem";
import type { DesignFieldsProps } from "./fieldContext";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";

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

/**
 * A mitered joint's miters, each sized on its own and chosen with a check box for each corner, or
 * with `corners`, one choice of Bottom, Top or Both, and whether a half pin or a half tail sits
 * beside them.
 */
export function MiteredEdges({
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
