import type { Dispatch } from "react";
import type { JSX } from "react";
import { useEffect } from "react";
import { useRef } from "react";
import { OpenJson } from "../export/FileActions";
import type { DesignerAction } from "../state/designer";

/**
 * A dialog shown on opening, when nothing is saved in this browser: start a new design in the
 * wizard or open a design file. Escape, Close or a press outside the panel keeps the sample design.
 */
export function StartDialog({
  onNew,
  dispatch,
}: {
  readonly onNew: () => void;
  readonly dispatch: Dispatch<DesignerAction>;
}): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const shown = dialog.current;
    if (shown === null || shown.open) return;
    shown.showModal();
    first.current?.focus();
  }, []);
  const close = (): void => {
    dialog.current?.close();
  };
  return (
    <dialog
      ref={dialog}
      className="dialog start"
      aria-labelledby="start-title"
      aria-describedby="start-hint"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) ev.currentTarget.close();
      }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id="start-title">Start a design</h2>
          <button type="button" className="button" onClick={close}>
            Close
          </button>
        </header>
        <p id="start-hint" className="hint">
          Answer a few questions for a new design, or open a design file you saved. Close this to
          try a sample joint.
        </p>
        <div className="start-actions">
          <button
            ref={first}
            type="button"
            className="button primary"
            onClick={() => {
              close();
              onNew();
            }}
          >
            New design
          </button>
          <OpenJson label="Open a design file" dispatch={dispatch} onPick={close} />
        </div>
      </div>
    </dialog>
  );
}
