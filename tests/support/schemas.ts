import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { SchemaObject } from "ajv/dist/2020";
import { Ajv2020 } from "ajv/dist/2020";
import { attempt } from "../../src/core/attempt";
import { DocumentError } from "../../src/core/document/documentError";
import { parseDocument } from "../../src/core/document/readDocument";

const SCHEMA = join(import.meta.dirname, "../../schema");

function isSchema(value: unknown): value is SchemaObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A JSON Schema file in `schema/`, by its file name. */
export function schemaFile(name: string): SchemaObject {
  const parsed: unknown = JSON.parse(readFileSync(join(SCHEMA, name), "utf8"));
  if (!isSchema(parsed)) {
    throw new Error(`${name} is not a JSON Schema object`);
  }
  return parsed;
}

/** The design document's schema. */
export const DESIGN_SCHEMA = schemaFile("dovetail-design.schema.json");

/** The backup file's schema. */
export const BACKUP_SCHEMA = schemaFile("dovetail-designs.schema.json");

const ajv = new Ajv2020({ strictTypes: false });

/** Whether a value is a design document by its schema. */
export const validDesign = ajv.compile(DESIGN_SCHEMA);

/** Whether a value is a backup file by its schema. */
export const validBackup = ajv.compile(BACKUP_SCHEMA);

/** Whether `read` takes a document's text without a {@link DocumentError}. */
export function readerTakes(read: (source: string) => unknown, document: unknown): boolean {
  return !(attempt(() => read(JSON.stringify(document)), DocumentError) instanceof DocumentError);
}

/** Whether the reader takes a value as a design document. */
export function readerTakesDesign(value: unknown): boolean {
  return readerTakes(parseDocument, value);
}
