import type { JSX } from "react";
import { useId } from "react";
import { SPECIES } from "../../core/boards/species";
import { isSpeciesKey } from "../../core/boards/species";
import type { SpeciesKey } from "../../core/boards/species";
import { speciesColor } from "../../core/boards/species";
import { speciesName } from "../../core/boards/species";

const CUSTOM = "custom";
const NAMES: ReadonlyArray<SpeciesKey> = Object.keys(SPECIES).filter(isSpeciesKey);

/**
 * A board's wood: one of the named woods, or a color of your own. Choosing the suggested wood
 * leaves the field unset.
 */
export function SpeciesField({
  label,
  value,
  suggestion,
  onChange,
}: {
  readonly label: string;
  readonly value: string | undefined;
  readonly suggestion: string;
  readonly onChange: (value: string | undefined) => void;
}): JSX.Element {
  const id = useId();
  const shown = (value ?? suggestion).toLowerCase();
  const named = isSpeciesKey(shown);
  return (
    <div className="dtaw-field-row species">
      <label className="dtaw-label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="dtaw-input"
        value={named ? shown : CUSTOM}
        onChange={(ev) => {
          const choice = ev.target.value;
          if (choice === CUSTOM) {
            onChange(speciesColor(shown));
          } else {
            onChange(choice === suggestion ? undefined : choice);
          }
        }}
      >
        {NAMES.map((name) => (
          <option key={name} value={name}>
            {speciesName(name)}
          </option>
        ))}
        <option value={CUSTOM}>Custom color</option>
      </select>
      {named ? (
        <span className="swatch" style={{ background: speciesColor(shown) }} aria-hidden="true" />
      ) : (
        <input
          type="color"
          aria-label={`${label} color`}
          value={shown}
          onChange={(ev) => {
            onChange(ev.target.value);
          }}
        />
      )}
    </div>
  );
}
