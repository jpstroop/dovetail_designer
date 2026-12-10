import { useEffect } from "react";
import { useReducer } from "react";
import { useRef } from "react";
import { useState } from "react";
import { attempt } from "../../core/attempt";
import { attemptAsync } from "../../core/attempt";
import type { Design } from "../../core/design/design";
import { designName } from "../../core/design/designName";
import { DocumentError } from "../../core/document/documentError";
import { documentKind } from "../../core/document/documentKind";
import { parseDocument } from "../../core/document/readDocument";
import { serializeDocument } from "../../core/document/writeDocument";
import { autoSave } from "./autoSave";
import { findSaved } from "./designCollection";
import { importDesigns } from "./designCollection";
import { importMessage } from "./designCollection";
import type { StatusMessage } from "./designer";
import { START } from "./designer";
import type { DesignStore } from "./designStore";
import type { DesignSummary } from "./designStore";
import { StoreError } from "./designStore";
import type { Library } from "./library";
import { LOADING } from "./library";
import { libraryReducer } from "./library";
import { loadOpenId } from "./openDesign";
import { saveOpenId } from "./openDesign";
import { uniqueName } from "./uniqueName";

/** The message for a file that holds neither a design nor a backup. */
export const WRONG_FILE = "That file isn’t a dovetail design or backup.";

/**
 * How opening a file went: whether a single design in it was opened, and a message to show, or
 * undefined when storage failed and the problem says why.
 */
export interface FileOutcome {
  readonly opened: boolean;
  readonly message: StatusMessage | undefined;
}

/** The saved designs as the app sees them, and what it can do with them. */
export interface SavedDesigns extends Library {
  /** The store, for reading and writing several designs at once. */
  readonly store: DesignStore;
  /**
   * Runs work on the store, showing a {@link StoreError} as the problem and giving undefined for
   * it. Work that `writes` clears the problem when it works.
   */
  readonly run: <T>(work: () => Promise<T>, writes: boolean) => Promise<T | undefined>;
  /** Saves a design as a new saved design under this name, numbered if it is taken, and opens it. */
  readonly create: (design: Design, name: string) => Promise<void>;
  /**
   * Saves any waiting change to the open design, then saves the design shown as a new saved
   * design and opens it, so both start the same and later changes go to the copy. The copy takes the open design's name, or the sample's default name, numbered as
   * {@link SavedDesigns.create} does. Resolves to the copy's name, or undefined when it couldn't
   * be saved.
   */
  readonly saveAsNew: () => Promise<string | undefined>;
  /**
   * Opens a file of one design or a backup of several. A design is saved under the file's name,
   * or opened when the same design is saved under that name; a backup is imported, and with no
   * saved design open, the most recently changed one opens.
   */
  readonly openFile: (text: string, fileName: string) => Promise<FileOutcome>;
  /** Opens a saved design. */
  readonly open: (summary: DesignSummary) => Promise<void>;
  /** Renames a saved design, numbering the name if another design has it. */
  readonly rename: (id: string, name: string) => Promise<void>;
  /** Renames the open design as {@link SavedDesigns.rename} does; a design not saved has no name. */
  readonly renameOpen: (name: string) => Promise<void>;
  /**
   * Deletes a saved design. Deleting the open one opens the most recently changed of the rest,
   * or the starting design and the start dialog when none remain.
   */
  readonly remove: (id: string) => Promise<void>;
}

function fileBase(fileName: string): string {
  return fileName.replace(/\.json$/i, "");
}

function failed(text: string): FileOutcome {
  return { opened: false, message: { text, error: true } };
}

/**
 * Keeps the designer's design in the store: opens the design last worked on, saves every change
 * to the open design, and opens, creates, renames and deletes saved designs. `setDesign` shows a
 * design and `report` a message.
 */
export function useSavedDesigns({
  store,
  storage,
  design,
  json,
  setDesign,
  report,
}: {
  readonly store: DesignStore;
  readonly storage: Pick<Storage, "getItem" | "setItem">;
  readonly design: Design;
  readonly json: string;
  readonly setDesign: (design: Design) => void;
  readonly report: (message: StatusMessage) => void;
}): SavedDesigns {
  const [library, dispatch] = useReducer(libraryReducer, LOADING);
  const openId = useRef<string | undefined>(undefined);
  const started = useRef(false);
  const remember = (id: string): void => {
    const refused = attempt(() => {
      saveOpenId(storage, id);
    }, StoreError);
    if (refused instanceof StoreError) dispatch({ type: "problem", problem: refused.message });
  };
  const [saver] = useState(() => {
    const made = autoSave(store, {
      created: ({ id, name }) => {
        openId.current = id;
        dispatch({ type: "opened", id, name });
        report({ text: `Saved as “${name}”. Click the name to rename it.`, error: false });
        remember(id);
      },
      status: (saving) => {
        dispatch({ type: "saving", saving });
      },
      settled: (problem) => {
        dispatch({ type: "problem", problem: problem?.message });
      },
    });
    made.follow(undefined, "", serializeDocument(START));
    return made;
  });

  const run = async <T>(work: () => Promise<T>, writes: boolean): Promise<T | undefined> => {
    try {
      const done = await work();
      if (writes) dispatch({ type: "problem", problem: undefined });
      return done;
    } catch (err) {
      if (!(err instanceof StoreError)) throw err;
      dispatch({ type: "problem", problem: err.message });
      return undefined;
    }
  };

  const takenNames = async (except?: string): Promise<ReadonlyArray<string>> =>
    (await store.list()).flatMap(({ id, name }) => (id === except ? [] : [name]));

  const show = (next: Design, id: string | undefined, name: string): void => {
    saver.follow(id, name, serializeDocument(next));
    openId.current = id;
    dispatch({ type: "shown", id, name });
    setDesign(next);
    if (id !== undefined) remember(id);
  };

  const showText = (text: string, summary: DesignSummary): boolean => {
    const opened = attempt(() => parseDocument(text), DocumentError);
    if (opened instanceof DocumentError) {
      report({ text: `Could not open “${summary.name}”: ${opened.message}`, error: true });
      return false;
    }
    show(opened, summary.id, summary.name);
    return true;
  };

  const openNewest = async (): Promise<boolean> => {
    const [newest] = await store.list();
    return newest !== undefined && showText(await store.load(newest.id), newest);
  };

  const saveNew = async (next: Design, name: string): Promise<string | undefined> => {
    const saved = await run(async () => {
      await saver.flush();
      const unique = uniqueName(name, await takenNames());
      return store.save({ name: unique, text: serializeDocument(next) });
    }, true);
    show(next, saved?.id, saved?.name ?? name);
    return saved?.name;
  };

  const create = async (next: Design, name: string): Promise<void> => {
    await saveNew(next, name);
  };

  const open = (summary: DesignSummary): Promise<void> =>
    run(async () => {
      await saver.flush();
      showText(await store.load(summary.id), summary);
    }, false);

  const rename = (id: string, name: string): Promise<void> =>
    run(async () => {
      const unique = uniqueName(name, await takenNames(id));
      await store.rename(id, unique);
      saver.rename(id, unique);
      dispatch({ type: "renamed", id, name: unique });
    }, true);

  const openDesignFile = async (text: string, fileName: string): Promise<FileOutcome> => {
    const opened = attempt(() => parseDocument(text), DocumentError);
    if (opened instanceof DocumentError) {
      return failed(`Could not open ${fileName}: ${opened.message}`);
    }
    const name = fileBase(fileName);
    const same = await run(() => findSaved(store, name, serializeDocument(opened)), false);
    if (same === undefined) await create(opened, name);
    else await open(same);
    report({ text: `Opened ${fileName}.`, error: false });
    return { opened: true, message: undefined };
  };

  const importBackup = async (text: string, fileName: string): Promise<FileOutcome> => {
    const imported = await run(async () => {
      const done = await attemptAsync(() => importDesigns(store, text), DocumentError);
      if (!(done instanceof DocumentError) && openId.current === undefined) {
        await saver.flush();
        await openNewest();
      }
      return done;
    }, true);
    if (imported === undefined) return { opened: false, message: undefined };
    if (imported instanceof DocumentError) {
      return failed(`Could not open ${fileName}: ${imported.message}`);
    }
    return { opened: false, message: { text: importMessage(imported), error: false } };
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run(async () => {
      const summaries = await store.list();
      const remembered = loadOpenId(storage);
      const first = summaries.find(({ id }) => id === remembered) ?? summaries[0];
      return first !== undefined && showText(await store.load(first.id), first);
    }, false).then((opened) => {
      if (opened !== true) dispatch({ type: "start" });
      dispatch({ type: "ready" });
    });
  }, []);

  useEffect(() => {
    saver.change(json, design);
  }, [saver, json, design]);

  useEffect(() => {
    const flush = (): void => {
      void saver.flush();
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [saver]);

  return {
    ...library,
    store,
    run,
    create,
    saveAsNew: () => saveNew(design, library.name ?? designName(design)),
    open,
    openFile: (text, fileName) => {
      switch (documentKind(text)) {
        case "design":
          return openDesignFile(text, fileName);
        case "collection":
          return importBackup(text, fileName);
        case undefined:
          return Promise.resolve(failed(WRONG_FILE));
      }
    },
    rename,
    renameOpen: (name) =>
      openId.current === undefined ? Promise.resolve() : rename(openId.current, name),
    remove: (id) =>
      run(async () => {
        await saver.flush();
        await store.remove(id);
        if (id !== openId.current) return;
        if (await openNewest()) return;
        show(START, undefined, "");
        dispatch({ type: "start" });
      }, true),
  };
}
