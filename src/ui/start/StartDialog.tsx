import type { JSX } from "react";
import { useEffect } from "react";
import { useRef } from "react";
import type { DesignStorage } from "dtaw-common";
import { FilePicker } from "dtaw-common";
import { unreadable } from "dtaw-common";
import type { Design } from "../../core/design/design";
import { documentKind } from "../../core/document/documentKind";
import type { DialogHint } from "../dialog/Dialog";
import { Dialog } from "../dialog/Dialog";
import type { StatusMessage } from "dtaw-common";

const WRONG_FILE = "That file isn’t a dovetail design or backup.";

const HINT: DialogHint = {
  text: "Start a new design, or open a design file or a backup. Or close this and try the sample joint.",
  describes: true,
};

function openFile(
  storage: DesignStorage<Design>,
  onMessage: (message: StatusMessage) => void,
  text: string,
  fileName: string,
): Promise<void> {
  switch (documentKind(text)) {
    case "design":
      return storage.openFile(text, fileName);
    case "collection":
      return storage.restore(text, fileName).then((message) => {
        if (message !== undefined) {
          onMessage({ text: message, error: false });
        }
      });
    case undefined:
      onMessage({ text: WRONG_FILE, error: true });
      return Promise.resolve();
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
    <Dialog
      ref={dialog}
      className="dtaw-dialog-narrow start"
      title="Start a design"
      closeLabel="Close"
      hint={HINT}
      pressOutsideCloses
    >
      <div className="dtaw-dialog-buttons start-actions">
        <button
          ref={first}
          type="button"
          className="dtaw-button dtaw-button-primary"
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
            void openFile(storage, onMessage, text, fileName);
          }}
          onUnreadable={(fileName) => {
            close();
            onMessage({ text: unreadable(fileName), error: true });
          }}
        />
      </div>
    </Dialog>
  );
}
