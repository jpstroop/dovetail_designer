import type { JSX } from "react";
import { useState } from "react";
import { attempt } from "../../core/attempt";
import { DesignError } from "../../core/designError";
import { plainMessage } from "../problem";
import { useFieldId } from "./fieldContext";
import type { Scale } from "./scales";

/** What an optional field follows while it is unset, and how to unset it. */
export interface Optional {
  readonly suggestion: number | undefined;
  readonly onReset: () => void;
}

interface Draft {
  readonly text: string;
  /** Why the text can't be read, or undefined when it reads. */
  readonly error: string | undefined;
  /** Whether typing was finished with the text unread, so the error shows. */
  readonly settled: boolean;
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

interface DraftField {
  readonly text: string;
  readonly shownProblem: string | undefined;
  readonly type: (typed: string) => void;
  readonly finish: () => void;
  readonly clear: () => void;
}

function useDraft(
  scale: Scale,
  shown: number | undefined,
  problem: string | undefined,
  onChange: (value: number) => void,
): DraftField {
  const [draft, setDraft] = useState<Draft | undefined>(undefined);
  return {
    text: draft?.text ?? (shown === undefined ? "" : scale.format(shown)),
    shownProblem: (draft?.settled === true ? draft.error : undefined) ?? problem,
    type: (typed): void => {
      const read = attempt(() => scale.parse(typed), DesignError);
      if (read instanceof DesignError) {
        setDraft({
          text: typed,
          error: plainMessage({ message: read.message, field: undefined }),
          settled: draft?.settled === true,
        });
        return;
      }
      setDraft({ text: typed, error: undefined, settled: false });
      onChange(read);
    },
    finish: (): void => {
      if (draft === undefined) {
        return;
      }
      setDraft(draft.error === undefined ? undefined : { ...draft, settled: true });
    },
    clear: (): void => {
      setDraft(undefined);
    },
  };
}

/**
 * A slider and a text field for one number. The text field takes anything the scale reads, such
 * as fractions with units for a length, and applies it whenever it reads as it is typed. Text it
 * can't read is reported once typing is done, on leaving the field or pressing Enter, and kept for
 * fixing. An optional field shows its suggestion until it is set, with a button to go back to it.
 */
export function NumberField({
  id: local,
  label,
  scale,
  value,
  optional,
  onChange,
  problem,
}: NumberFieldProps): JSX.Element {
  const id = useFieldId(local);
  const shown = value ?? optional?.suggestion;
  const following = optional !== undefined && value === undefined;
  const { min, max, step } = scale.range;
  const { text, shownProblem, type, finish, clear } = useDraft(scale, shown, problem, onChange);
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
          clear();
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
          type(ev.target.value);
        }}
        onKeyDown={(ev) => {
          if (ev.key === "Enter") {
            finish();
          }
        }}
        onBlur={finish}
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
              clear();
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
