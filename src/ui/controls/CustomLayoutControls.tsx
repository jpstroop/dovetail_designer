import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import type { Evaluation } from "../../core/evaluate";
import type { CustomLayout } from "../../core/layout/layout";
import { problemAt } from "../problem";
import { withPinWidth } from "./customLayout";
import { withTailAdded } from "./customLayout";
import { withTailRemoved } from "./customLayout";
import { withTailWeight } from "./customLayout";
import { NumberField } from "./NumberField";
import { lengthScale } from "./scales";
import { numberScale } from "./scales";
import { SLIDERS } from "./sliders";

function pinLabel(index: number, last: number): string {
  if (index === 0) return "Pin 1, bottom edge";
  return index === last ? `Pin ${index + 1}, top edge` : `Pin ${index + 1}`;
}

/** Every pin's width and every tail's weight of a custom layout, with tails added at the top. */
export function CustomLayoutControls({
  design,
  layout,
  suggestions,
  evaluation,
  onChange,
}: {
  readonly design: Design;
  readonly layout: CustomLayout;
  readonly suggestions: Suggestions;
  readonly evaluation: Evaluation;
  readonly onChange: (design: Design) => void;
}): JSX.Element {
  const put = (next: CustomLayout): void => {
    onChange({ ...design, layout: next });
  };
  const length = lengthScale(design.units, SLIDERS.pinWidth);
  const weight = numberScale(SLIDERS.tailWeight);
  const last = layout.pinWidths.length - 1;
  const tails = layout.pinWidths.slice(1);
  const pinsProblem = problemAt(evaluation, "layout.pin_widths");
  const weightsProblem = problemAt(evaluation, "layout.tail_weights");
  return (
    <div className="custom">
      <h3 className="subheading">Pin widths at the baseline</h3>
      {layout.pinWidths.map((width, index) => (
        <NumberField
          key={`pin-${index}`}
          id={`pin-${index}`}
          label={pinLabel(index, last)}
          scale={length}
          value={width}
          onChange={(value) => {
            put(withPinWidth(layout, index, value));
          }}
          problem={problemAt(evaluation, `layout.pin_widths.${index}`)}
        />
      ))}
      {pinsProblem !== undefined && (
        <p className="problem" role="alert">
          {pinsProblem}
        </p>
      )}
      <h3 className="subheading">Tail weights, bottom to top</h3>
      {tails.map((_, index) => (
        <NumberField
          key={`weight-${index}`}
          id={`weight-${index}`}
          label={`Tail ${index + 1}`}
          scale={weight}
          value={layout.tailWeights?.[index]}
          optional={{
            suggestion: suggestions.tailWeight,
            onReset: () => {
              put(withTailWeight(layout, index, undefined, suggestions.tailWeight));
            },
          }}
          onChange={(value) => {
            put(withTailWeight(layout, index, value, suggestions.tailWeight));
          }}
          problem={problemAt(evaluation, `layout.tail_weights.${index}`)}
        />
      ))}
      {weightsProblem !== undefined && (
        <p className="problem" role="alert">
          {weightsProblem}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          className="button"
          onClick={() => {
            put(withTailAdded(layout, suggestions.pinWidth, suggestions.tailWeight));
          }}
        >
          Add a tail
        </button>
        <button
          type="button"
          className="button"
          disabled={tails.length <= 1}
          onClick={() => {
            put(withTailRemoved(layout));
          }}
        >
          Remove a tail
        </button>
      </div>
    </div>
  );
}
