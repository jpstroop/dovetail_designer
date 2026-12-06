import type { JSX } from "react";
import type { Ref } from "react";
import { useImperativeHandle } from "react";
import { useRef } from "react";
import { useState } from "react";
import type { Design } from "../../core/design/design";
import { Wizard } from "./Wizard";
import type { WizardState } from "./wizardState";
import { startWizard } from "./wizardState";

/** Opens the wizard. */
export interface NewDesignHandle {
  readonly open: () => void;
}

/**
 * The New design wizard in a dialog, opened through its handle and starting from the current
 * design. Finishing gives the new design and its name to `onFinish`; Cancel or Escape leaves
 * things as they were.
 */
export function NewDesign({
  design,
  onFinish,
  ref,
}: {
  readonly design: Design;
  readonly onFinish: (design: Design, name: string) => void;
  readonly ref?: Ref<NewDesignHandle>;
}): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<WizardState | undefined>(undefined);
  const open = (): void => {
    setState(startWizard(design));
    dialog.current?.showModal();
  };
  useImperativeHandle(ref, () => ({ open }));
  return (
    <dialog ref={dialog} className="dialog wizard-dialog" aria-labelledby="wizard-title">
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id="wizard-title">New design</h2>
          <button
            type="button"
            className="button"
            onClick={() => {
              dialog.current?.close();
            }}
          >
            Cancel
          </button>
        </header>
        <p className="hint">
          Answer each question, or take the suggestion offered. Answers that match a suggestion are
          left unset, so they keep following it when you change other things later.
        </p>
        {state !== undefined && (
          <Wizard
            state={state}
            onState={setState}
            onFinish={(next, name) => {
              onFinish(next, name);
              setState(undefined);
              dialog.current?.close();
            }}
          />
        )}
      </div>
    </dialog>
  );
}
