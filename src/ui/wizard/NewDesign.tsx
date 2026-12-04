import type { JSX } from "react";
import type { Ref } from "react";
import { useImperativeHandle } from "react";
import { useRef } from "react";
import { useState } from "react";
import type { Design } from "../../core/design/design";
import { Wizard } from "./Wizard";
import type { WizardState } from "./wizardState";
import { startWizard } from "./wizardState";

/** Opens the wizard from outside its button. */
export interface NewDesignHandle {
  readonly open: () => void;
}

/**
 * A New design button that opens the wizard in a dialog. Finishing replaces the current design;
 * Cancel or Escape leaves it as it was.
 */
export function NewDesign({
  design,
  onFinish,
  ref,
}: {
  readonly design: Design;
  readonly onFinish: (design: Design) => void;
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
    <>
      <button type="button" className="button" onClick={open}>
        New design
      </button>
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
            Answer each question, or take the suggestion offered. Answers that match a suggestion
            are left unset, so they keep following it when you change other things later.
          </p>
          {state !== undefined && (
            <Wizard
              state={state}
              onState={setState}
              onFinish={(next) => {
                onFinish(next);
                setState(undefined);
                dialog.current?.close();
              }}
            />
          )}
        </div>
      </dialog>
    </>
  );
}
