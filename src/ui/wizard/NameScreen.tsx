import type { JSX } from "react";
import { useId } from "react";
import type { Design } from "../../core/design/design";
import { NAME_LABEL } from "../../core/wizard/wizardScreens";
import type { WizardScreen } from "../../core/wizard/wizardState";
import { wizardSummary } from "../../core/wizard/wizardSummary";

/**
 * The wizard's last screen: the design's name, offered from the joint, and the choices made, each
 * with a button back to the screen that sets it.
 */
export function NameScreen({
  design,
  name,
  onName,
  onGo,
}: {
  readonly design: Design;
  readonly name: string;
  readonly onName: (name: string) => void;
  readonly onGo: (screen: WizardScreen) => void;
}): JSX.Element {
  const id = useId();
  return (
    <>
      <div className="dtaw-field">
        <label className="dtaw-label" htmlFor={id}>
          {NAME_LABEL}
        </label>
        <input
          id={id}
          className="dtaw-input"
          type="text"
          autoComplete="off"
          autoFocus
          value={name}
          onFocus={(ev) => {
            ev.currentTarget.select();
          }}
          onChange={(ev) => {
            onName(ev.target.value);
          }}
        />
      </div>
      <dl className="wizard-summary">
        {wizardSummary(design).map(({ screen, label, text }) => (
          <div key={label} className="wizard-summary-line">
            <dt>{label}</dt>
            <dd>{text}</dd>
            <dd>
              <button
                type="button"
                className="link-button"
                aria-label={`Change ${label.toLowerCase()}`}
                onClick={() => {
                  onGo(screen);
                }}
              >
                Change
              </button>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
