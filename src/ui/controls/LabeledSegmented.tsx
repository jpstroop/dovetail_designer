import type { ComponentProps } from "react";
import type { JSX } from "react";
import type { Segment } from "dtaw-common";
import { Segmented } from "dtaw-common";

/** A row of buttons choosing one of several, with its label shown beside or above it. */
export function LabeledSegmented<O extends Segment<string>>({
  label,
  choices,
  value,
  onChange,
}: ComponentProps<typeof Segmented<O>>): JSX.Element {
  return (
    <div className="choice">
      <span className="dtaw-label">{label}</span>
      <Segmented label={label} choices={choices} value={value} onChange={onChange} />
    </div>
  );
}
