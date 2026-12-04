import type { Dispatch } from "react";
import type { JSX } from "react";
import type { Design } from "../../core/design/design";
import { designFileName } from "../../core/design/designFileName";
import type { DesignerAction } from "../state/designer";
import { downloadText } from "./download";

/**
 * A button that opens a design saved as JSON, or reports a file it couldn't read. `onPick` runs
 * as soon as a file is chosen.
 */
export function OpenJson({
  label,
  dispatch,
  onPick,
}: {
  readonly label: string;
  readonly dispatch: Dispatch<DesignerAction>;
  readonly onPick?: () => void;
}): JSX.Element {
  return (
    <label className="button file" title="Open a design saved as JSON">
      {label}
      <input
        type="file"
        accept=".json,application/json"
        onChange={(ev) => {
          const input = ev.currentTarget;
          const file = input.files?.[0];
          input.value = "";
          if (file === undefined) return;
          onPick?.();
          file.text().then(
            (text) => {
              dispatch({ type: "open", text, name: file.name });
            },
            () => {
              dispatch({
                type: "message",
                message: { text: `Could not read ${file.name}.`, error: true },
              });
            },
          );
        }}
      />
    </label>
  );
}

/** Opening and saving the design as JSON, and printing the layout once the design works. */
export function FileActions({
  design,
  json,
  works,
  dispatch,
}: {
  readonly design: Design;
  readonly json: string;
  readonly works: boolean;
  readonly dispatch: Dispatch<DesignerAction>;
}): JSX.Element {
  return (
    <>
      <OpenJson label="Open JSON" dispatch={dispatch} />
      <button
        type="button"
        className="button"
        title="Save the design as a file you can open again later"
        onClick={() => {
          downloadText(json, designFileName(design), "application/json");
        }}
      >
        Save JSON
      </button>
      <button
        type="button"
        className="button"
        disabled={!works}
        onClick={() => {
          window.print();
        }}
      >
        Print
      </button>
    </>
  );
}
