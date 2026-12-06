import type { JSX } from "react";
import { useReducer } from "react";
import { useRef } from "react";
import { attemptAsync } from "../../core/attempt";
import { nameFileName } from "../../core/design/designFileName";
import { DocumentError } from "../../core/document/documentError";
import { downloadText } from "../export/download";
import { OpenFile } from "../export/OpenFile";
import { unreadable } from "../export/OpenFile";
import { COLLECTION_FILE_NAME } from "../state/designCollection";
import { exportDesigns } from "../state/designCollection";
import type { StatusMessage } from "../state/designer";
import type { DesignSummary } from "../state/designStore";
import type { SavedDesigns } from "../state/savedDesigns";
import { DesignRow } from "./DesignRow";
import type { Row } from "./DesignRow";
import { IDLE } from "./DesignRow";

interface DialogState {
  readonly list: ReadonlyArray<DesignSummary> | undefined;
  readonly row: Row;
  readonly note: StatusMessage | undefined;
}

type DialogAction =
  | { readonly type: "reset" }
  | { readonly type: "listed"; readonly list: ReadonlyArray<DesignSummary> }
  | { readonly type: "row"; readonly row: Row }
  | { readonly type: "note"; readonly note: StatusMessage };

const CLOSED: DialogState = { list: undefined, row: IDLE, note: undefined };

const JSON_TYPE = "application/json";

function dialogReducer(state: DialogState, action: DialogAction): DialogState {
  switch (action.type) {
    case "reset":
      return CLOSED;
    case "listed":
      return { ...state, list: action.list, row: IDLE };
    case "row":
      return { ...state, row: action.row };
    case "note":
      return { ...state, note: action.note };
  }
}

/**
 * A My designs button that opens a dialog of the designs saved in this browser: New design, then
 * the list, the most recently changed first and the open one marked, to open, rename, download
 * or delete one; Open file… for a design file or a backup; and Back up all. Escape, Close or a
 * press outside the panel closes it.
 */
export function MyDesigns({
  designs,
  onNew,
}: {
  readonly designs: SavedDesigns;
  readonly onNew: () => void;
}): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, dispatch] = useReducer(dialogReducer, CLOSED);
  const { list, row, note } = state;
  const { store, run } = designs;
  const close = (): void => {
    dialog.current?.close();
  };
  const refresh = async (): Promise<ReadonlyArray<DesignSummary> | undefined> => {
    const listed = await run(() => store.list(), false);
    if (listed !== undefined) dispatch({ type: "listed", list: listed });
    return listed;
  };
  const show = (next: StatusMessage | undefined): void => {
    if (next !== undefined) dispatch({ type: "note", note: next });
  };
  const open = (): void => {
    dispatch({ type: "reset" });
    dialog.current?.showModal();
    void refresh();
  };
  return (
    <>
      <button type="button" className="button" onClick={open}>
        My designs
      </button>
      <dialog
        ref={dialog}
        className="dialog designs"
        aria-labelledby="designs-title"
        onClick={(ev) => {
          if (ev.target === ev.currentTarget) ev.currentTarget.close();
        }}
      >
        <div className="dialog-body">
          <header className="dialog-head">
            <h2 id="designs-title">My designs</h2>
            <button type="button" className="button" onClick={close}>
              Close
            </button>
          </header>
          <p className="hint">
            Saved in this browser on this device. Changes save as you work. Back up now and then,
            because clearing your browser data deletes them.
          </p>
          {designs.problem !== undefined && (
            <p className="problem" role="alert">
              {designs.problem}
            </p>
          )}
          <div className="designs-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => {
                close();
                onNew();
              }}
            >
              New design
            </button>
          </div>
          {list?.length === 0 && <p className="hint">No designs are saved yet.</p>}
          {list !== undefined && list.length > 0 && (
            <ul className="design-list" aria-label="Saved designs">
              {list.map((summary) => (
                <DesignRow
                  key={summary.id}
                  summary={summary}
                  open={summary.id === designs.openId}
                  row={row}
                  onRow={(next) => {
                    dispatch({ type: "row", row: next });
                  }}
                  onOpen={() => {
                    close();
                    void designs.open(summary);
                  }}
                  onRename={(name) => {
                    void designs.rename(summary.id, name).then(refresh);
                  }}
                  onDownload={() => {
                    void run(() => store.load(summary.id), false).then((text) => {
                      if (text !== undefined) {
                        downloadText(text, nameFileName(summary.name), JSON_TYPE);
                      }
                    });
                  }}
                  onDelete={() => {
                    void designs
                      .remove(summary.id)
                      .then(refresh)
                      .then((left) => {
                        if (left?.length === 0) close();
                      });
                  }}
                />
              ))}
            </ul>
          )}
          <div className="designs-actions">
            <OpenFile
              onText={(text, fileName) => {
                void designs.openFile(text, fileName).then(async ({ opened, message }) => {
                  if (opened) {
                    close();
                    return;
                  }
                  show(message);
                  await refresh();
                });
              }}
              onUnreadable={(fileName) => {
                show({ text: unreadable(fileName), error: true });
              }}
            />
            <button
              type="button"
              className="button"
              disabled={list === undefined || list.length === 0}
              onClick={() => {
                void run(() => attemptAsync(() => exportDesigns(store), DocumentError), false).then(
                  (exported) => {
                    if (exported instanceof DocumentError) {
                      show({ text: `Could not back up: ${exported.message}`, error: true });
                    } else if (exported !== undefined) {
                      downloadText(exported, COLLECTION_FILE_NAME, JSON_TYPE);
                    }
                  },
                );
              }}
            >
              Back up all
            </button>
          </div>
          {note !== undefined && (
            <p className={note.error ? "problem" : "hint"} role="status">
              {note.text}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
