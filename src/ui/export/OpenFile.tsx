import type { JSX } from "react";

/** What the Open file button says, everywhere it appears. */
export const OPEN_FILE_LABEL = "Open file…";

/**
 * An Open file button that picks a JSON file and gives its text and name to `onText`, or its name
 * to `onUnreadable` when it can't be read. `onPick` runs as soon as a file is chosen.
 */
export function OpenFile({
  onText,
  onUnreadable,
  onPick,
}: {
  readonly onText: (text: string, fileName: string) => void;
  readonly onUnreadable: (fileName: string) => void;
  readonly onPick?: () => void;
}): JSX.Element {
  return (
    <label className="button file" title="Open a design file or a backup">
      {OPEN_FILE_LABEL}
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
              onText(text, file.name);
            },
            () => {
              onUnreadable(file.name);
            },
          );
        }}
      />
    </label>
  );
}

/** The message for a file that couldn't be read. */
export function unreadable(fileName: string): string {
  return `Could not read ${fileName}.`;
}
