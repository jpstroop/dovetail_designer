import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import type { Evaluation } from "../../core/evaluate";
import type { HalfTails } from "../../core/joint/halfTails";
import { halfTails } from "../../core/joint/halfTails";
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

function label(
  name: string,
  index: number,
  last: number,
  atBottom: boolean,
  atTop: boolean,
): string {
  if (index === 0 && atBottom) {
    return `${name} 1, bottom edge`;
  }
  return index === last && atTop ? `${name} ${index + 1}, top edge` : `${name} ${index + 1}`;
}

function TailActions({
  layout,
  ends,
  suggestions,
  onLayout,
}: {
  readonly layout: CustomLayout;
  readonly ends: HalfTails;
  readonly suggestions: Suggestions;
  readonly onLayout: (next: CustomLayout) => void;
}): JSX.Element {
  return (
    <div className="actions">
      <button
        type="button"
        className="button"
        onClick={() => {
          onLayout(withTailAdded(layout, suggestions.pinWidth, suggestions.tailWeight, ends));
        }}
      >
        Add a tail
      </button>
      <button
        type="button"
        className="button"
        disabled={layout.pinWidths.length <= 2}
        onClick={() => {
          onLayout(withTailRemoved(layout, ends));
        }}
      >
        Remove a tail
      </button>
    </div>
  );
}

/**
 * Every pin's width and every tail's weight of a custom layout, half tails included, with tails
 * added at the top.
 */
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
  const ends = halfTails(design.joint);
  const last = layout.pinWidths.length - 1;
  const suggested = suggestions.tailWeights;
  const lastTail = suggested.length - 1;
  const pinsProblem = problemAt(evaluation, "layout.pin_widths");
  const weightsProblem = problemAt(evaluation, "layout.tail_weights");
  return (
    <div className="custom">
      <h3 className="subheading">Pin widths at the baseline</h3>
      {layout.pinWidths.map((width, index) => (
        <NumberField
          key={`pin-${index}`}
          id={`pin-${index}`}
          label={label("Pin", index, last, !ends.bottom, !ends.top)}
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
      {suggested.map((suggestion, index) => (
        <NumberField
          key={`weight-${index}`}
          id={`weight-${index}`}
          label={label("Tail", index, lastTail, ends.bottom, ends.top)}
          scale={weight}
          value={layout.tailWeights?.[index]}
          optional={{
            suggestion,
            onReset: () => {
              put(withTailWeight(layout, index, undefined, suggested));
            },
          }}
          onChange={(value) => {
            put(withTailWeight(layout, index, value, suggested));
          }}
          problem={problemAt(evaluation, `layout.tail_weights.${index}`)}
        />
      ))}
      {weightsProblem !== undefined && (
        <p className="problem" role="alert">
          {weightsProblem}
        </p>
      )}
      <TailActions layout={layout} ends={ends} suggestions={suggestions} onLayout={put} />
    </div>
  );
}
