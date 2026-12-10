import type { JSX } from "react";
import { useEffect } from "react";
import { useRef } from "react";
import type { DesignStorage } from "dtaw-storage";
import { FilePicker } from "dtaw-storage";
import { unreadable } from "dtaw-storage";
import type { Design } from "../../core/design/design";
import { documentKind } from "../../core/document/documentKind";
import type { StatusMessage } from "../state/designer";

/** The message for a file that holds neither a design nor a backup. */
export const WRONG_FILE = "That file isn’t a dovetail design or backup.";

function openFile(
  storage: DesignStorage<Design>,
  onMessage: (message: StatusMessage) => void,
  text: string,
  fileName: string,
): void {
  switch (documentKind(text)) {
    case "design":
      void storage.openFile(text, fileName);
      return;
    case "collection":
      void storage.restore(text, fileName).then((message) => {
        if (message !== undefined) {
          onMessage({ text: message, error: false });
        }
      });
      return;
    case undefined:
      onMessage({ text: WRONG_FILE, error: true });
  }
}

/**
 * A dialog shown when no design opens at the start: start a new design in the wizard, or open a
 * design file or restore a backup into `storage`, with `onMessage` saying how a backup went or why
 * a file couldn't be opened. Escape, Close or a press outside the panel keeps the sample design,
 * untitled.
 */
export function StartDialog({
  storage,
  onNew,
  onMessage,
}: {
  readonly storage: DesignStorage<Design>;
  readonly onNew: () => void;
  readonly onMessage: (message: StatusMessage) => void;
}): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const shown = dialog.current;
    if (shown === null || shown.open) {
      return;
    }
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
        if (ev.target === ev.currentTarget) {
          ev.currentTarget.close();
        }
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
          Start a new design, or open a design file or a backup. Or close this and try the sample
          joint.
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
          <FilePicker
            label="Open file…"
            onText={(text, fileName) => {
              close();
              openFile(storage, onMessage, text, fileName);
            }}
            onUnreadable={(fileName) => {
              close();
              onMessage({ text: unreadable(fileName), error: true });
            }}
          />
        </div>
      </div>
    </dialog>
  );
}
