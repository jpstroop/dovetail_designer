import type { Design } from "../design/design";
import { ParseError } from "../parseError";
import type { JSONObject } from "dtaw-common/core";
import { COLLECTION_FORMAT } from "./documentFormat";
import { COLLECTION_SCHEMA } from "./documentFormat";
import { COLLECTION_VERSION } from "./documentFormat";
import type { Fields } from "./fields";
import type { FieldPlace } from "./fields";
import { fail } from "./fields";
import { inner } from "./fields";
import { object } from "./fields";
import { onlyKnown } from "./fields";
import { parseObject } from "./fields";
import { pathOf } from "./fields";
import { readHeader } from "./fields";
import { readList } from "./fields";
import { required } from "./fields";
import { shown } from "./fields";
import { text } from "./fields";
import { readDesign } from "./readDocument";
import { writeDocument } from "./writeDocument";

/** One design in a file of several: its name, when it was last saved and the design itself. */
export interface CollectionEntry {
  readonly name: string;
  /** When the design was last saved, as an ISO 8601 time; `updated` in the file. */
  readonly saved: string;
  readonly document: Design;
}

const ROOT_KEYS: ReadonlyArray<string> = ["$schema", "format", "version", "designs"];
const ENTRY_KEYS: ReadonlyArray<string> = ["name", "updated", "document"];

function time(value: unknown): string {
  const ms = Date.parse(text(value));
  if (Number.isNaN(ms)) {
    throw new ParseError(`expected a date and time, got ${shown(value)}`);
  }
  return new Date(ms).toISOString();
}

function readEntry(fields: Fields, path: string): CollectionEntry {
  const place: FieldPlace = { fields, path };
  onlyKnown(place, ENTRY_KEYS);
  const name = required(place, "name", text);
  const saved = required(place, "updated", time);
  const document = inner(place, "document") ?? fail(pathOf(place, "document"), "required");
  return { name, saved, document: readDesign(document) };
}

/**
 * Several designs as one file's JSON text: a header naming its JSON Schema, the format and the
 * version, then each design's name, when it last changed and its design document. The design
 * documents inside don't name a schema.
 */
export function serializeCollection(entries: ReadonlyArray<CollectionEntry>): string {
  const file: JSONObject = {
    $schema: COLLECTION_SCHEMA,
    format: COLLECTION_FORMAT,
    version: COLLECTION_VERSION,
    designs: entries.map(({ name, saved, document }) => ({
      name,
      updated: saved,
      document: writeDocument(document),
    })),
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

/**
 * Reads a file of several designs, with each one's time made an ISO 8601 time. Throws a
 * {@link DocumentError} naming the field at fault for anything malformed, a design document
 * included, so a file is taken whole or not at all.
 */
export function parseCollection(source: string): ReadonlyArray<CollectionEntry> {
  const place = parseObject(source, "a designs file");
  onlyKnown(place, ROOT_KEYS);
  readHeader(place, COLLECTION_FORMAT, COLLECTION_VERSION);
  const path = pathOf(place, "designs");
  const designs = readList(place, "designs", object) ?? fail(path, "required");
  return designs.map((fields, index) => readEntry(fields, `${path}.${index}`));
}
