import type { JSX } from "react";
import { Fragment } from "react";
import { layoutOfType } from "../../core/design/designOfType";
import type { Evaluation } from "../../core/evaluate";
import { endPinsApply } from "../../core/joint/halfTails";
import { evenOnly } from "../../core/joint/joint";
import type { RandomLayout } from "../../core/layout/layout";
import type { SpacedLayout } from "../../core/layout/layout";
import { failsWithin } from "../problem";
import { problemAt } from "../problem";
import { CustomLayoutControls } from "./CustomLayoutControls";
import { EndPinsFields } from "./EndPinsFields";
import { FoldingSection } from "../FoldingSection";
import type { SpacedField } from "./spacedFields";
import { spacedFields } from "./spacedFields";
import { LAYOUT_CHOICES } from "./labels";
import type { DesignFieldsProps } from "./designFieldsProps";
import { NumberField } from "./NumberField";
import { lengthScale } from "./scales";
import { Segmented } from "./Segmented";
import { SLIDERS } from "./sliders";
import { ProblemText } from "../ProblemText";

function LayoutField({
  field,
  evaluation,
  put,
}: {
  readonly field: SpacedField;
  readonly evaluation: Evaluation;
  readonly put: (layout: SpacedLayout) => void;
}): JSX.Element {
  const set = (value: number | undefined): void => {
    put(field.next(value));
  };
  const { action } = field;
  const shown = (
    <NumberField
      label={field.label}
      scale={field.scale}
      value={field.value}
      optional={{
        suggestion: field.suggestion,
        onReset: () => {
          set(undefined);
        },
      }}
      onChange={set}
      problem={problemAt(evaluation, `layout.${field.key}`)}
    />
  );
  if (action === undefined) {
    return shown;
  }
  return (
    <div className="with-action">
      {shown}
      <button
        type="button"
        className="dtaw-button"
        onClick={() => {
          put(action.next());
        }}
      >
        {action.text}
      </button>
    </div>
  );
}

function SamePinsField({
  layout,
  put,
}: {
  readonly layout: RandomLayout;
  readonly put: (layout: SpacedLayout) => void;
}): JSX.Element {
  return (
    <label className="dtaw-check">
      <input
        type="checkbox"
        checked={layout.samePins !== false}
        onChange={(ev) => {
          put(
            ev.target.checked
              ? { ...layout, samePins: undefined, pinWidthMin: undefined, pinWidthMax: undefined }
              : { ...layout, samePins: false, pinWidth: undefined },
          );
        }}
      />
      All pins the same width
    </label>
  );
}

function SpacedControls({
  design,
  layout,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps & { readonly layout: SpacedLayout }): JSX.Element {
  const length = lengthScale(design.units, SLIDERS.pinWidth);
  const put = (next: SpacedLayout): void => {
    onChange({ ...design, layout: next });
  };
  return (
    <>
      {spacedFields(layout, length, suggestions).map((field) => (
        <Fragment key={field.key}>
          <LayoutField field={field} evaluation={evaluation} put={put} />
          {field.key === "seed" && layout.type === "random" && (
            <SamePinsField layout={layout} put={put} />
          )}
        </Fragment>
      ))}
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
          options={LAYOUT_CHOICES}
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
    <FoldingSection title="Layout" failing={failsWithin(evaluation, ["layout"])}>
      <LayoutFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
    </FoldingSection>
  );
}
