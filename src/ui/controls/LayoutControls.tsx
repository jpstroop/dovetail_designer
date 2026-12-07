import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import { layoutOfType } from "../../core/design/suggestions";
import type { Evaluation } from "../../core/evaluate";
import { endPinsApply } from "../../core/joint/halfTails";
import { evenOnly } from "../../core/joint/joint";
import type { EndPins } from "../../core/layout/layout";
import type { LayoutType } from "../../core/layout/layout";
import type { SpacedLayout } from "../../core/layout/layout";
import { LAYOUT_LABELS } from "../../core/layout/layout";
import { LAYOUT_TYPES } from "../../core/layout/layout";
import { failsWithin } from "../problem";
import { problemAt } from "../problem";
import { CustomLayoutControls } from "./CustomLayoutControls";
import { ControlSection } from "./ControlSection";
import type { DesignFieldsProps } from "./fieldContext";
import { NumberField } from "./NumberField";
import type { Scale } from "./scales";
import { countScale } from "./scales";
import { lengthScale } from "./scales";
import { numberScale } from "./scales";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { SLIDERS } from "./sliders";

const LAYOUTS: ReadonlyArray<Segment<LayoutType>> = LAYOUT_TYPES.map((value) => ({
  value,
  label: LAYOUT_LABELS[value],
}));

const END_PIN_CHOICES: ReadonlyArray<Segment<EndPins>> = [
  { value: "half", label: "Half" },
  { value: "full", label: "Full" },
  { value: "custom", label: "Custom" },
];

/** A fresh seed for a random layout: any of the slider's seeds but the current one. */
export function nextSeed(current: number, random: number): number {
  const count = SLIDERS.seed.max + 1;
  return (current + 1 + Math.floor(random * (count - 1))) % count;
}

interface FieldProps {
  readonly id: string;
  readonly label: string;
  readonly scale: Scale;
  readonly value: number | undefined;
  readonly suggestion: number;
  readonly field: string;
  readonly set: (value: number | undefined) => void;
  readonly evaluation: Evaluation;
}

function LayoutField({
  id,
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
      id={id}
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
        id="tails"
        label="Tails"
        scale={countScale(SLIDERS.tails)}
        value={layout.tails}
        suggestion={suggestions.tails}
        field="tails"
        set={(tails) => {
          put({ ...layout, tails });
        }}
      />
      {layout.type !== "random" && (
        <LayoutField
          evaluation={evaluation}
          id="pin-width"
          label="Pin width at baseline"
          scale={length}
          value={layout.pinWidth}
          suggestion={suggestions.pinWidth}
          field="pin_width"
          set={(pinWidth) => {
            put({ ...layout, pinWidth });
          }}
        />
      )}
      {layout.type === "graduated" && (
        <LayoutField
          evaluation={evaluation}
          id="ratio"
          label="Ratio"
          scale={numberScale(SLIDERS.ratio)}
          value={layout.ratio}
          suggestion={suggestions.ratio}
          field="ratio"
          set={(ratio) => {
            put({ ...layout, ratio });
          }}
        />
      )}
      {layout.type === "random" && (
        <>
          <div className="with-action">
            <LayoutField
              evaluation={evaluation}
              id="seed"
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
            id="pin-width-min"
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
            id="pin-width-max"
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
            id="variation"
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
      )}
      {endPinsApply(design.joint) && (
        <>
          <Segmented
            label="End pins"
            options={END_PIN_CHOICES}
            value={layout.endPins ?? suggestions.endPins}
            onChange={(endPins) => {
              put(
                endPins === "custom"
                  ? { ...layout, endPins, endPinWidth: suggestions.endPinWidth }
                  : {
                      ...layout,
                      endPins: endPins === suggestions.endPins ? undefined : endPins,
                      endPinWidth: undefined,
                    },
              );
            }}
          />
          {layout.endPins === "custom" && (
            <NumberField
              id="end-pin-width"
              label="End pin width at baseline"
              scale={length}
              value={layout.endPinWidth}
              onChange={(endPinWidth) => {
                put({ ...layout, endPinWidth });
              }}
              problem={problemAt(evaluation, "layout.end_pin_width")}
            />
          )}
        </>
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
      {problem !== undefined && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}

/** The layout's fields in the controls' Layout section. */
export function LayoutControls(props: DesignFieldsProps): JSX.Element {
  return (
    <ControlSection id="layout" title="Layout" failing={failsWithin(props.evaluation, ["layout"])}>
      <LayoutFields {...props} />
    </ControlSection>
  );
}
