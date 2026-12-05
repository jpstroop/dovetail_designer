import type { JSX } from "react";
import type { Board } from "../../core/design/design";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import type { Evaluation } from "../../core/evaluate";
import type { Units } from "../../core/units/length";
import { plainMessage } from "../problem";
import { problemAt } from "../problem";
import { JointControls } from "./JointControls";
import { LayoutControls } from "./LayoutControls";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { SpeciesField } from "./SpeciesField";
import { lengthScale } from "./scales";
import { slopeScale } from "./scales";
import { SLIDERS } from "./sliders";

const UNIT_CHOICES: ReadonlyArray<Segment<Units>> = [
  { value: "in", label: "Inches" },
  { value: "mm", label: "Millimeters" },
];

type Role = "tail" | "pin";

function BoardFields({
  role,
  design,
  thickness,
  species,
  evaluation,
  onChange,
}: {
  readonly role: Role;
  readonly design: Design;
  readonly thickness: number;
  readonly species: string;
  readonly evaluation: Evaluation;
  readonly onChange: (design: Design) => void;
}): JSX.Element {
  const key = role === "tail" ? "tailBoard" : "pinBoard";
  const board = design[key];
  const name = role === "tail" ? "Tail board" : "Pin board";
  const set = (next: Board): void => {
    onChange({ ...design, [key]: next });
  };
  return (
    <>
      <NumberField
        id={`${role}-thickness`}
        label={`${name} thickness`}
        scale={lengthScale(design.units, SLIDERS.thickness)}
        value={board.thickness}
        optional={{
          suggestion: thickness,
          onReset: () => {
            set({ ...board, thickness: undefined });
          },
        }}
        onChange={(value) => {
          set({ ...board, thickness: value });
        }}
        problem={problemAt(evaluation, `${role}_board.thickness`)}
      />
      <SpeciesField
        id={`${role}-species`}
        label={`${name} wood`}
        value={board.species}
        suggestion={species}
        onChange={(value) => {
          set({ ...board, species: value });
        }}
      />
    </>
  );
}

/**
 * Every field of the design, applied as it changes: units, sizes, boards, joint and layout. The
 * proud and chamfer are left out for a mitered half-blind joint, where nothing stands proud. A
 * problem shows beside the field it names, or above the controls when it names none.
 */
export function ControlsPanel({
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
  const { units } = design;
  const general = evaluation.kind === "failed" && evaluation.field === undefined;
  const proud = design.proud ?? suggestions.proud;
  return (
    <aside className="panel controls" aria-label="Controls">
      {general && (
        <p className="problem general" role="alert">
          {plainMessage(evaluation)}
        </p>
      )}
      <section className="group" aria-labelledby="size-heading">
        <h2 id="size-heading" className="heading">
          Size
        </h2>
        <Segmented
          label="Units"
          options={UNIT_CHOICES}
          value={units}
          onChange={(value) => {
            onChange({ ...design, units: value });
          }}
        />
        <NumberField
          id="width"
          label="Width"
          scale={lengthScale(units, SLIDERS.width)}
          value={design.width}
          onChange={(width) => {
            onChange({ ...design, width });
          }}
          problem={problemAt(evaluation, "width")}
        />
        <NumberField
          id="slope"
          label="Slope"
          scale={slopeScale(SLIDERS.slope)}
          value={design.slope}
          optional={{
            suggestion: suggestions.slope,
            onReset: () => {
              onChange({ ...design, slope: undefined });
            },
          }}
          onChange={(slope) => {
            onChange({ ...design, slope });
          }}
          problem={problemAt(evaluation, "slope")}
        />
        {design.joint.type !== "mitered_half_blind" && (
          <NumberField
            id="proud"
            label="Proud"
            scale={lengthScale(units, SLIDERS.proud)}
            value={design.proud}
            optional={{
              suggestion: suggestions.proud,
              onReset: () => {
                onChange({ ...design, proud: undefined });
              },
            }}
            onChange={(value) => {
              onChange({ ...design, proud: value });
            }}
            problem={problemAt(evaluation, "proud")}
          />
        )}
        {design.joint.type !== "mitered_half_blind" &&
          (proud > 0 || design.chamfer !== undefined) && (
            <NumberField
              id="chamfer"
              label="Chamfer"
              scale={lengthScale(units, SLIDERS.chamfer)}
              value={design.chamfer}
              optional={{
                suggestion: suggestions.chamfer,
                onReset: () => {
                  onChange({ ...design, chamfer: undefined });
                },
              }}
              onChange={(chamfer) => {
                onChange({ ...design, chamfer });
              }}
              problem={problemAt(evaluation, "chamfer")}
            />
          )}
      </section>
      <section className="group" aria-labelledby="boards-heading">
        <h2 id="boards-heading" className="heading">
          Boards
        </h2>
        <BoardFields
          role="tail"
          design={design}
          thickness={suggestions.tailThickness}
          species={suggestions.tailSpecies}
          evaluation={evaluation}
          onChange={onChange}
        />
        <BoardFields
          role="pin"
          design={design}
          thickness={suggestions.pinThickness}
          species={suggestions.pinSpecies}
          evaluation={evaluation}
          onChange={onChange}
        />
      </section>
      <JointControls
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
      <LayoutControls
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
    </aside>
  );
}
