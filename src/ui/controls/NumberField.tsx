import type { JSX } from "react";
import { useState } from "react";
import { attempt } from "../../core/attempt";
import { DesignError } from "../../core/designError";
import { plainMessage } from "../problem";
import type { Scale } from "./scales";

/** What an optional field follows while it is unset, and how to unset it. */
export interface Optional {
  readonly suggestion: number | undefined;
  readonly onReset: () => void;
}

/** A numeric field's props. */
export interface NumberFieldProps {
  readonly id: string;
  readonly label: string;
  readonly scale: Scale;
  /** The value set, or undefined when the field follows its suggestion. */
  readonly value: number | undefined;
  /**
   * For a field that may be left unset: its suggestion, undefined when there is none to offer,
   * and how to go back to it.
   */
  readonly optional?: Optional | undefined;
  readonly onChange: (value: number) => void;
  /** What is wrong with the field, from evaluating the design. */
  readonly problem?: string | undefined;
}

/**
 * A slider and a text field for one number. The text field takes anything the scale reads, such
 * as fractions with units for a length, and applies it as it is typed. An optional field shows
 * its suggestion until it is set, with a button to go back to it.
 */
export function NumberField({
  id,
  label,
  scale,
  value,
  optional,
  onChange,
  problem,
}: NumberFieldProps): JSX.Element {
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const [typo, setTypo] = useState<string | undefined>(undefined);
  const shown = value ?? optional?.suggestion;
  const following = optional !== undefined && value === undefined;
  const text = draft ?? (shown === undefined ? "" : scale.format(shown));
  const { min, max, step } = scale.range;
  const shownProblem = typo ?? problem;
  return (
    <div className={following ? "field following" : "field"}>
      <label id={`${id}-label`} htmlFor={id}>
        {label}
      </label>
      <input
        className="slider"
        type="range"
        aria-labelledby={`${id}-label`}
        min={min}
        max={max}
        step={step}
        value={shown === undefined ? min : scale.toSlider(shown)}
        onChange={(ev) => {
          setDraft(undefined);
          setTypo(undefined);
          onChange(scale.fromSlider(Number(ev.target.value)));
        }}
      />
      <input
        id={id}
        className="number"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={shownProblem !== undefined}
        aria-describedby={shownProblem === undefined ? undefined : `${id}-problem`}
        value={text}
        onChange={(ev) => {
          const typed = ev.target.value;
          setDraft(typed);
          const read = attempt(() => scale.parse(typed), DesignError);
          if (read instanceof DesignError) {
            setTypo(plainMessage({ message: read.message, field: undefined }));
            return;
          }
          setTypo(undefined);
          onChange(read);
        }}
        onBlur={() => {
          setDraft(undefined);
          setTypo(undefined);
        }}
      />
      {optional !== undefined &&
        (following ? (
          <span className="suggested">Suggested</span>
        ) : (
          <button
            type="button"
            className="reset"
            aria-label={`Use the suggested ${label.toLowerCase()}`}
            onClick={() => {
              setDraft(undefined);
              setTypo(undefined);
              optional.onReset();
            }}
          >
            Use suggested
          </button>
        ))}
      {shownProblem !== undefined && (
        <p id={`${id}-problem`} className="problem" role="alert">
          {shownProblem}
        </p>
      )}
    </div>
  );
}
