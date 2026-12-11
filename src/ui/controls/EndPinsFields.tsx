import type { JSX } from "react";
import type { Suggestions } from "../../core/design/suggestions";
import type { Evaluation } from "../../core/evaluate";
import type { EndPins } from "../../core/layout/layout";
import type { SpacedLayout } from "../../core/layout/layout";
import { problemAt } from "../problem";
import { NumberField } from "./NumberField";
import type { Scale } from "./scales";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";

const END_PIN_CHOICES: ReadonlyArray<Segment<EndPins>> = [
  { value: "half", label: "Half" },
  { value: "full", label: "Full" },
  { value: "custom", label: "Custom" },
];

/**
 * A spaced layout's end pins: half or all of an interior pin, or a width given, with the width
 * shown only for custom end pins and starting at the width the choice had.
 */
export function EndPinsFields({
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
  return (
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
  );
}
