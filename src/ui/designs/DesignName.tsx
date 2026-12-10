import type { JSX } from "react";
import type { Ref } from "react";
import { useImperativeHandle } from "react";
import { useRef } from "react";
import { useState } from "react";
import type { SaveStatus } from "../state/autoSave";

const SAVE_TEXT: Readonly<Record<SaveStatus, string>> = {
  saving: "Saving…",
  saved: "Saved",
  failed: "Not saved",
};

function Pencil(): JSX.Element {
  return (
    <svg className="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M11.5 1.5l3 3L5 14H2v-3z M9.5 3.5l3 3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Opens the name field holding this name, selected to type over, as clicking the name does. */
export interface DesignNameHandle {
  readonly rename: (name: string) => void;
}

/**
 * The open design's name beside the title, and whether its latest change is saved. Clicking the
 * name turns it into a field: Enter or leaving the field renames the design, Escape cancels, and
 * an empty name is refused. A design not yet saved shows as the sample, not saved. Its handle
 * opens the field too.
 */
export function DesignName({
  name,
  saving,
  onRename,
  ref,
}: {
  readonly name: string | undefined;
  readonly saving: SaveStatus;
  readonly onRename: (name: string) => void;
  readonly ref?: Ref<DesignNameHandle>;
}): JSX.Element {
  const [draft, setDraft] = useState<string | undefined>(undefined);
  useImperativeHandle(ref, () => ({ rename: setDraft }));
  const cancelled = useRef(false);
  const finish = (value: string): void => {
    const trimmed = value.trim();
    if (cancelled.current || trimmed === "") {
      cancelled.current = false;
      setDraft(undefined);
      return;
    }
    setDraft(undefined);
    if (trimmed !== name) onRename(trimmed);
  };
  const shown = (): JSX.Element => {
    if (name === undefined) return <span className="open-design">Sample</span>;
    if (draft === undefined) {
      return (
        <button
          type="button"
          className="open-design"
          aria-label={`Rename ${name}`}
          title="Rename this design"
          onClick={() => {
            setDraft(name);
          }}
        >
          {name}
          <Pencil />
        </button>
      );
    }
    return (
      <input
        type="text"
        className="design-name-field header-name-field"
        aria-label="Design name"
        value={draft}
        autoFocus
        onFocus={(ev) => {
          ev.currentTarget.select();
        }}
        onChange={(ev) => {
          setDraft(ev.currentTarget.value);
        }}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" && draft.trim() !== "") ev.currentTarget.blur();
          if (ev.key === "Escape") {
            ev.preventDefault();
            cancelled.current = true;
            ev.currentTarget.blur();
          }
        }}
        onBlur={(ev) => {
          finish(ev.currentTarget.value);
        }}
      />
    );
  };
  return (
    <>
      {shown()}
      <span className="save-status" role="status">
        {name === undefined ? "Not saved" : SAVE_TEXT[saving]}
      </span>
    </>
  );
}
