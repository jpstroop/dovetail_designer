import type { JSX } from "react";
import type { Ref } from "react";
import { useImperativeHandle } from "react";
import { useRef } from "react";
import { useState } from "react";
import type { Design } from "../../core/design/design";
import { Wizard } from "./Wizard";
import type { WizardState } from "./wizardState";
import { startWizard } from "./wizardState";
import { wizardReducer } from "./wizardState";

/** Opens the wizard. */
export interface NewDesignHandle {
  readonly open: () => void;
}

/**
 * The New design wizard in a dialog, opened through its handle and starting from the current
 * design. Finishing gives the new design and its name to `onFinish`, and closes the wizard once
 * that resolves true; when it resolves false the wizard stays on its last screen with every choice
 * kept. Cancel or Escape leaves things as they were.
 */
export function NewDesign({
  design,
  onFinish,
  ref,
}: {
  readonly design: Design;
  readonly onFinish: (design: Design, name: string) => Promise<boolean>;
  readonly ref?: Ref<NewDesignHandle> | undefined;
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
          Note: this dialog will help you get started. Everything can be changed later.
        </p>
        {state !== undefined && (
          <Wizard
            state={state}
            dispatch={(action) => {
              setState(wizardReducer(state, action));
            }}
            onFinish={(next, name) => {
              void onFinish(next, name).then((created) => {
                if (!created) return;
                setState(undefined);
                dialog.current?.close();
              });
            }}
          />
        )}
      </div>
    </dialog>
  );
}
