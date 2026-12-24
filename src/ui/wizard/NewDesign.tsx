import type { JSX } from "react";
import type { Ref } from "react";
import { useImperativeHandle } from "react";
import { useReducer } from "react";
import { Modal } from "dtaw-common";
import type { ModalHint } from "dtaw-common";
import type { Design } from "../../core/design/design";
import { useDialogOpen } from "../dialog/useDialogOpen";
import { Wizard } from "./Wizard";
import { WIZARD_NOTE } from "../../core/wizard/wizardScreens";
import { WIZARD_TITLE } from "../../core/wizard/wizardScreens";
import { newDesignReducer } from "./newDesignState";

const HINT: ModalHint = {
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
  const [shown, setShown] = useDialogOpen(false);
  const [state, dispatch] = useReducer(newDesignReducer, undefined);
  const open = (): void => {
    dispatch({ type: "start", design });
    setShown(true);
  };
  const close = (): void => {
    setShown(false);
  };
  useImperativeHandle(ref, () => ({ open }));
  return (
    <Modal
      className="dtaw-dialog-wide wizard-dialog"
      title={WIZARD_TITLE}
      head={
        <button type="button" className="dtaw-button" onClick={close}>
          Cancel
        </button>
      }
      hint={HINT}
      open={shown}
      onClose={close}
    >
      {state !== undefined && (
        <Wizard
          state={state}
          dispatch={dispatch}
          onFinish={(next, name) => {
            void onFinish(next, name).then((created) => {
              if (!created) return;
              dispatch({ type: "close" });
              close();
            });
          }}
        />
      )}
    </Modal>
  );
}
