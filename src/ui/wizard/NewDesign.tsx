import type { JSX } from "react";
import type { Ref } from "react";
import { useImperativeHandle } from "react";
import { useRef } from "react";
import { useReducer } from "react";
import type { Design } from "../../core/design/design";
import type { DialogHint } from "../dialog/Dialog";
import { Dialog } from "../dialog/Dialog";
import { Wizard } from "./Wizard";
import { WIZARD_NOTE } from "../../core/wizard/wizardScreens";
import { WIZARD_TITLE } from "../../core/wizard/wizardScreens";
import { newDesignReducer } from "./newDesignState";

const HINT: DialogHint = {
  text: WIZARD_NOTE,
  describes: false,
};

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
  const [state, dispatch] = useReducer(newDesignReducer, undefined);
  const open = (): void => {
    dispatch({ type: "start", design });
    dialog.current?.showModal();
  };
  useImperativeHandle(ref, () => ({ open }));
  return (
    <Dialog
      ref={dialog}
      className="dtaw-dialog-wide wizard-dialog"
      title={WIZARD_TITLE}
      closeLabel="Cancel"
      hint={HINT}
      pressOutsideCloses={false}
    >
      {state !== undefined && (
        <Wizard
          state={state}
          dispatch={dispatch}
          onFinish={(next, name) => {
            void onFinish(next, name).then((created) => {
              if (!created) return;
              dispatch({ type: "close" });
              dialog.current?.close();
            });
          }}
        />
      )}
    </Dialog>
  );
}
