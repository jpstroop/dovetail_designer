import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import { layoutOfType } from "../../core/design/designOfType";
import type { LayoutKey } from "../../core/document/fieldPath";
import type { Evaluation } from "../../core/evaluate";
import { endPinsApply } from "../../core/joint/halfTails";
import { evenOnly } from "../../core/joint/joint";
import type { LayoutType } from "../../core/layout/layout";
import type { EvenLayout } from "../../core/layout/layout";
import type { GraduatedLayout } from "../../core/layout/layout";
import type { SpacedLayout } from "../../core/layout/layout";
import { LAYOUT_LABELS } from "../../core/layout/layout";
import { LAYOUT_TYPES } from "../../core/layout/layout";
import { failsWithin } from "../problem";
import { problemAt } from "../problem";
import { CustomLayoutControls } from "./CustomLayoutControls";
import { EndPinsFields } from "./EndPinsFields";
import { ControlSection } from "./ControlSection";
import type { DesignFieldsProps } from "./designFields";
import { NumberField } from "./NumberField";
import type { Scale } from "./scales";
import { nextSeed } from "./seed";
import { countScale } from "./scales";
import { lengthScale } from "./scales";
import { numberScale } from "./scales";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { SLIDERS } from "./sliders";
import { ProblemText } from "../ProblemText";

const LAYOUTS: ReadonlyArray<Segment<LayoutType>> = LAYOUT_TYPES.map((value) => ({
  value,
  label: LAYOUT_LABELS[value],
}));

interface FieldProps {
  readonly label: string;
  readonly scale: Scale;
  readonly value: number | undefined;
  readonly suggestion: number;
  /** The layout field set, which also names the field's id. */
  readonly field: Exclude<LayoutKey, "type" | "end_pin_width">;
  readonly set: (value: number | undefined) => void;
  readonly evaluation: Evaluation;
}

function LayoutField({
  label,
  scale,
  value,
  suggestion,
  field,
  set,
  evaluation,
}: FieldProps): JSX.Element {
  return (
    <NumberField
      label={label}
      scale={scale}
      value={value}
      optional={{
        suggestion,
        onReset: () => {
          set(undefined);
        },
      }}
      onChange={set}
      problem={problemAt(evaluation, `layout.${field}`)}
    />
  );
}

function typeFields({
  layout,
  length,
  suggestions,
  evaluation,
  put,
}: {
  readonly layout: SpacedLayout;
  readonly length: Scale;
  readonly suggestions: Suggestions;
  readonly evaluation: Evaluation;
  readonly put: (layout: SpacedLayout) => void;
}): JSX.Element {
  const pinWidthField = (pinned: EvenLayout | GraduatedLayout): JSX.Element => (
    <LayoutField
      evaluation={evaluation}
      label="Pin width at baseline"
      scale={length}
      value={pinned.pinWidth}
      suggestion={suggestions.pinWidth}
      field="pin_width"
      set={(pinWidth) => {
        put({ ...pinned, pinWidth });
      }}
    />
  );
  switch (layout.type) {
    case "even":
      return <>{pinWidthField(layout)}</>;
    case "graduated":
      return (
        <>
          {pinWidthField(layout)}
          <LayoutField
            evaluation={evaluation}
            label="Ratio"
            scale={numberScale(SLIDERS.ratio)}
            value={layout.ratio}
            suggestion={suggestions.ratio}
            field="ratio"
            set={(ratio) => {
              put({ ...layout, ratio });
            }}
          />
        </>
      );
    case "random":
      return (
        <>
          <div className="with-action">
            <LayoutField
              evaluation={evaluation}
              label="Seed"
              scale={countScale(SLIDERS.seed)}
              value={layout.seed}
              suggestion={suggestions.seed}
              field="seed"
              set={(seed) => {
                put({ ...layout, seed });
              }}
            />
            <button
              type="button"
              className="button"
              onClick={() => {
                put({ ...layout, seed: nextSeed(layout.seed ?? suggestions.seed, Math.random()) });
              }}
            >
              New seed
            </button>
          </div>
          <LayoutField
            evaluation={evaluation}
            label="Narrowest pin at baseline"
            scale={length}
            value={layout.pinWidthMin}
            suggestion={suggestions.pinWidthMin}
            field="pin_width_min"
            set={(pinWidthMin) => {
              put({ ...layout, pinWidthMin });
            }}
          />
          <LayoutField
            evaluation={evaluation}
            label="Widest pin at baseline"
            scale={length}
            value={layout.pinWidthMax}
            suggestion={suggestions.pinWidthMax}
            field="pin_width_max"
            set={(pinWidthMax) => {
              put({ ...layout, pinWidthMax });
            }}
          />
          <LayoutField
            evaluation={evaluation}
            label="Variation"
            scale={numberScale(SLIDERS.variation)}
            value={layout.variation}
            suggestion={suggestions.variation}
            field="variation"
            set={(variation) => {
              put({ ...layout, variation });
            }}
          />
        </>
      );
  }
}

function SpacedControls({
  design,
  layout,
  suggestions,
  evaluation,
  onChange,
}: {
  readonly design: Design;
  readonly layout: SpacedLayout;
  readonly suggestions: Suggestions;
  readonly evaluation: Evaluation;
  readonly onChange: (design: Design) => void;
}): JSX.Element {
  const length = lengthScale(design.units, SLIDERS.pinWidth);
  const put = (next: SpacedLayout): void => {
    onChange({ ...design, layout: next });
  };
  return (
    <>
      <LayoutField
        evaluation={evaluation}
        label="Tails"
        scale={countScale(SLIDERS.tails)}
        value={layout.tails}
        suggestion={suggestions.tails}
        field="tails"
        set={(tails) => {
          put({ ...layout, tails });
        }}
      />
      {typeFields({ layout, length, suggestions, evaluation, put })}
      {endPinsApply(design.joint) && (
        <EndPinsFields
          layout={layout}
          length={length}
          suggestions={suggestions}
          evaluation={evaluation}
          put={put}
        />
      )}
    </>
  );
}

/**
 * The layout's type and the fields that type takes; only the even layout's fields for a joint
 * that takes only that. A problem with the layout as a whole shows under them.
 */
export function LayoutFields({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  const { layout } = design;
  const problem = problemAt(evaluation, "layout");
  return (
    <>
      {!evenOnly(design.joint) && (
        <Segmented
          label="Layout type"
          options={LAYOUTS}
          value={layout.type}
          onChange={(type) => {
            onChange({ ...design, layout: layoutOfType(design, type) });
          }}
        />
      )}
      {layout.type === "custom" ? (
        <CustomLayoutControls
          design={design}
          layout={layout}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
        />
      ) : (
        <SpacedControls
          key={layout.type}
          design={design}
          layout={layout}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
        />
      )}
      <ProblemText text={problem} />
    </>
  );
}

/** The layout's fields in the controls' Layout section. */
export function LayoutControls({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <ControlSection title="Layout" failing={failsWithin(evaluation, ["layout"])}>
      <LayoutFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
    </ControlSection>
  );
}
