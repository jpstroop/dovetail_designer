import { attempt } from "../../core/attempt";
import type { DesignEntry } from "./designStore";
import type { DesignStore } from "./designStore";
import type { DesignSummary } from "./designStore";
import { StoreError } from "./designStore";

/** The start of each saved design's key; the design's id follows it. */
export const DESIGN_KEY_PREFIX = "dovetail-designer-design:";

/** Where the list of saved designs is kept: each one's id, name and when it last changed. */
export const DESIGN_INDEX_KEY = "dovetail-designer-designs";

/** The parts of the browser's storage a local store uses. */
export type DesignStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** What a local store needs besides its storage; tests give fixed ids and times. */
export interface LocalStoreOptions {
  /** A new design's id; a random UUID when left out. */
  readonly newId?: () => string;
  /** The time now, as an ISO 8601 time; the clock's when left out. */
  readonly now?: () => string;
}

const QUOTA_ERRORS: ReadonlyArray<string> = ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"];

const FULL =
  "This browser’s storage is full, so your designs aren’t being saved. Back them up, then delete " +
  "some you don’t need.";
const BLOCKED = "This browser blocks storage for this site, so your designs can’t be saved.";
const UNREADABLE = "The list of saved designs in this browser can’t be read.";
const GONE = "That design is no longer saved in this browser.";

/** Runs a call on the browser's storage, turning a refusal into a {@link StoreError}. */
export function guarded<T>(run: () => T): T {
  const result = attempt(run, DOMException);
  if (result instanceof DOMException) {
    throw new StoreError(QUOTA_ERRORS.includes(result.name) ? FULL : BLOCKED);
  }
  return result;
}

function isSummary(value: unknown): value is DesignSummary {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "updated" in value &&
    typeof value.updated === "string"
  );
}

function isIndex(value: unknown): value is ReadonlyArray<DesignSummary> {
  return Array.isArray(value) && value.every(isSummary);
}

function settled<T>(run: () => T): Promise<T> {
  return new Promise((resolve) => {
    resolve(run());
  });
}

/**
 * A design store in the browser's local storage: each design's document under its own key, and
 * one list of every design's id, name and when it last changed, written only when one of those
 * changes.
 */
export function localDesignStore(
  storage: DesignStorage,
  {
    newId = () => crypto.randomUUID(),
    now = () => new Date().toISOString(),
  }: LocalStoreOptions = {},
): DesignStore {
  const keyOf = (id: string): string => `${DESIGN_KEY_PREFIX}${id}`;
  const readIndex = (): ReadonlyArray<DesignSummary> => {
    const text = guarded(() => storage.getItem(DESIGN_INDEX_KEY));
    if (text === null) return [];
    const parsed = attempt((): unknown => JSON.parse(text), SyntaxError);
    if (!isIndex(parsed)) throw new StoreError(UNREADABLE);
    return parsed;
  };
  const writeIndex = (index: ReadonlyArray<DesignSummary>): void => {
    guarded(() => {
      storage.setItem(DESIGN_INDEX_KEY, JSON.stringify(index));
    });
  };
  const known = (id: string): ReadonlyArray<DesignSummary> => {
    const index = readIndex();
    if (!index.some((summary) => summary.id === id)) throw new StoreError(GONE);
    return index;
  };
  return {
    list: () => settled(() => [...readIndex()].sort((a, b) => b.updated.localeCompare(a.updated))),
    load: (id) =>
      settled(() => {
        const text = guarded(() => storage.getItem(keyOf(id)));
        if (text === null) throw new StoreError(GONE);
        return text;
      }),
    save: ({ id = newId(), name, text, updated = now() }: DesignEntry) =>
      settled(() => {
        const index = readIndex();
        guarded(() => {
          storage.setItem(keyOf(id), text);
        });
        const summary: DesignSummary = { id, name, updated };
        writeIndex([summary, ...index.filter((entry) => entry.id !== id)]);
        return summary;
      }),
    rename: (id, name) =>
      settled(() => {
        writeIndex(known(id).map((entry) => (entry.id === id ? { ...entry, name } : entry)));
      }),
    remove: (id) =>
      settled(() => {
        const index = readIndex();
        guarded(() => {
          storage.removeItem(keyOf(id));
        });
        writeIndex(index.filter((entry) => entry.id !== id));
      }),
  };
}
