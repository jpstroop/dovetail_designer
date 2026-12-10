import type { Design } from "../../core/design/design";
import { designName } from "../../core/design/designName";
import type { DesignStore } from "./designStore";
import type { DesignSummary } from "./designStore";
import { StoreError } from "./designStore";
import { uniqueName } from "./uniqueName";

/** How long changes must pause before they are saved, so a slider's drag saves once. */
export const SAVE_PAUSE_MS = 400;

/** Whether the open design's latest change is kept: still to be written, written, or not. */
export type SaveStatus = "saving" | "saved" | "failed";

/**
 * What an auto-save reports: a design it saved for the first time, how each save went, and
 * whether the latest change is kept.
 */
export interface AutoSaveEvents {
  /** The open design was saved for the first time and given this id. */
  readonly created: (summary: DesignSummary) => void;
  /** A save finished: undefined when it worked, else why it didn't. */
  readonly settled: (problem: StoreError | undefined) => void;
  /** Whether the latest change is kept, each time that changes. */
  readonly status: (status: SaveStatus) => void;
}

/** Saves the open design as it changes, one save at a time. */
export interface AutoSave {
  /**
   * Follows the design open now, after saving any change waiting for the one open before: its
   * id, undefined until it is first saved; its name; and its document text as saved.
   */
  readonly follow: (id: string | undefined, name: string, text: string) => void;
  /**
   * Notes the open design's document text, saved once changes pause. A design not yet saved is
   * saved under its default name, from the design, numbered if another design has it.
   */
  readonly change: (text: string, design: Design) => void;
  /** Saves later changes to the design with this id under its new name. */
  readonly rename: (id: string, name: string) => void;
  /** Saves any waiting change now, resolving once every save so far has finished. */
  readonly flush: () => Promise<void>;
  /**
   * Drops any waiting change, so the open design keeps what was last saved, resolving once every
   * save so far has finished.
   */
  readonly drop: () => Promise<void>;
}

interface Open {
  id: string | undefined;
  name: string;
  text: string;
}

interface Change {
  readonly text: string;
  readonly design: Design;
}

/** An auto-save writing to the store and telling `events` how it went. */
export function autoSave(store: DesignStore, events: AutoSaveEvents): AutoSave {
  let open: Open = { id: undefined, name: "", text: "" };
  let waiting: Change | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue: Promise<void> = Promise.resolve();
  let writing = 0;

  const kept = (): void => {
    if (writing === 0 && waiting === undefined) events.status("saved");
  };

  const stopTimer = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };

  const write = (): void => {
    stopTimer();
    if (waiting === undefined) return;
    const { text, design } = waiting;
    waiting = undefined;
    const target = open;
    target.text = text;
    writing += 1;
    queue = queue
      .then(async () => {
        if (target.id === undefined) {
          const taken = (await store.list()).map(({ name }) => name);
          target.name = uniqueName(designName(design), taken);
        }
        return store.save({ id: target.id, name: target.name, text });
      })
      .then((summary) => {
        writing -= 1;
        events.settled(undefined);
        if (target.id === undefined) {
          target.id = summary.id;
          if (target === open) events.created(summary);
        }
        kept();
      })
      .catch((err: unknown) => {
        if (!(err instanceof StoreError)) throw err;
        writing -= 1;
        events.settled(err);
        events.status("failed");
      });
  };

  return {
    follow: (id, name, text) => {
      write();
      open = { id, name, text };
    },
    change: (text, design) => {
      stopTimer();
      if (text === open.text) {
        if (waiting === undefined) return;
        waiting = undefined;
        kept();
        return;
      }
      if (waiting === undefined) events.status("saving");
      waiting = { text, design };
      timer = setTimeout(write, SAVE_PAUSE_MS);
    },
    rename: (id, name) => {
      if (open.id === id) open.name = name;
    },
    flush: () => {
      write();
      return queue;
    },
    drop: () => {
      stopTimer();
      waiting = undefined;
      return queue;
    },
  };
}
