import { attempt } from "../../core/attempt";
import type { CollectionEntry } from "../../core/document/collection";
import { parseCollection } from "../../core/document/collection";
import { serializeCollection } from "../../core/document/collection";
import { DocumentError } from "../../core/document/documentError";
import { parseDocument } from "../../core/document/readDocument";
import { serializeDocument } from "../../core/document/writeDocument";
import type { DesignStore } from "./designStore";
import type { DesignSummary } from "./designStore";
import { uniqueName } from "./uniqueName";

/** The names of the designs an import added and of those it skipped as already saved. */
export interface ImportReport {
  readonly added: ReadonlyArray<string>;
  readonly skipped: ReadonlyArray<string>;
}

/** The name an export of every saved design is downloaded under. */
export const COLLECTION_FILE_NAME = "dovetail-designs.json";

interface Saved extends DesignSummary {
  readonly text: string;
}

const NAMED_UP_TO = 3;

const LIST = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

function sameKey(name: string, text: string): string {
  return JSON.stringify([name, text]);
}

async function everySaved(store: DesignStore): Promise<ReadonlyArray<Saved>> {
  const summaries = await store.list();
  return Promise.all(
    summaries.map(async (summary) => ({ ...summary, text: await store.load(summary.id) })),
  );
}

/**
 * Every saved design as one file's text, the most recently changed first. Throws a
 * {@link DocumentError} naming a saved design that can't be read.
 */
export async function exportDesigns(store: DesignStore): Promise<string> {
  const entries = (await everySaved(store)).map(({ name, updated, text }): CollectionEntry => {
    const design = attempt(() => parseDocument(text), DocumentError);
    if (design instanceof DocumentError) {
      throw new DocumentError(`“${name}” can’t be read: ${design.message}`);
    }
    return { name, saved: updated, document: design };
  });
  return serializeCollection(entries);
}

/** The saved design with this name and document text, or undefined when there is none. */
export async function findSaved(
  store: DesignStore,
  name: string,
  text: string,
): Promise<DesignSummary | undefined> {
  return (await everySaved(store)).find((saved) => saved.name === name && saved.text === text);
}

/**
 * Adds each design in a file of several to the store, keeping when it last changed, and skips
 * one with the same name and document as a design already saved. A design whose name is taken
 * by a different one gets a number after its name. Nothing is added from a file that can't be
 * read: it throws a {@link DocumentError} naming the field at fault.
 */
export async function importDesigns(store: DesignStore, source: string): Promise<ImportReport> {
  const entries = parseCollection(source);
  const everything = await everySaved(store);
  const saved = new Set(everything.map(({ name, text }) => sameKey(name, text)));
  const taken = everything.map(({ name }) => name);
  const added: Array<string> = [];
  const skipped: Array<string> = [];
  for (const { name, saved: updated, document } of entries) {
    const text = serializeDocument(document);
    const key = sameKey(name, text);
    if (saved.has(key)) {
      skipped.push(name);
      continue;
    }
    const unique = uniqueName(name, taken);
    await store.save({ name: unique, text, updated });
    saved.add(sameKey(unique, text));
    taken.push(unique);
    added.push(unique);
  }
  return { added, skipped };
}

function names(list: ReadonlyArray<string>): string {
  return LIST.format(list.map((name) => `“${name}”`));
}

function count(list: ReadonlyArray<string>): string {
  return `${list.length} ${list.length === 1 ? "design" : "designs"}`;
}

/**
 * What an import did, in a sentence or two, naming the designs added and skipped, or only
 * counting them when there are more than three.
 */
export function importMessage({ added, skipped }: ImportReport): string {
  if (added.length === 0 && skipped.length === 0) return "The file holds no designs.";
  const addedText =
    added.length > NAMED_UP_TO
      ? `Added ${count(added)}.`
      : `Added ${count(added)}: ${names(added)}.`;
  const skippedText =
    skipped.length > NAMED_UP_TO
      ? `Skipped ${skipped.length} already saved.`
      : `Skipped ${count(skipped)} already saved: ${names(skipped)}.`;
  return [
    added.length === 0 ? "No designs added." : addedText,
    ...(skipped.length === 0 ? [] : [skippedText]),
  ].join(" ");
}
