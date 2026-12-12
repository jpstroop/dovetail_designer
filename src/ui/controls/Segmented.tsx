import type { JSX } from "react";

/** One choice of a segmented control. */
export interface Segment<T extends string> {
  readonly value: T;
  readonly label: string;
}

/** A row of buttons choosing one of the options, as a radio group. */
export function Segmented<T extends string, O extends Segment<T>>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: ReadonlyArray<O>;
  readonly value: T;
  readonly onChange: (option: O) => void;
}): JSX.Element {
  return (
    <div className="choice">
      <span className="dtaw-label">{label}</span>
      <div className="dtaw-segmented" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            className="dtaw-segment"
            onClick={() => {
              onChange(option);
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
