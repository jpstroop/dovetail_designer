import type { JSX } from "react";
import { useEffect } from "react";
import { useRef } from "react";
import { OpenFile } from "../export/OpenFile";
import { unreadable } from "../export/OpenFile";
import type { StatusMessage } from "../state/designer";

/**
 * A dialog shown when no design is saved in this browser: start a new design in the wizard or
 * open a design file or backup, whose text and name go to `onOpen`. Escape, Close or a press
 * outside the panel keeps the sample design.
 */
export function StartDialog({
  onNew,
  onOpen,
  onMessage,
}: {
  readonly onNew: () => void;
  readonly onOpen: (text: string, fileName: string) => void;
  readonly onMessage: (message: StatusMessage) => void;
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
          Start a new design, or open a file you saved. Or close this and try the sample joint. Your
          changes to it are saved.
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
          <OpenFile
            onText={onOpen}
            onUnreadable={(fileName) => {
              onMessage({ text: unreadable(fileName), error: true });
            }}
            onPick={close}
          />
        </div>
      </div>
    </dialog>
  );
}
