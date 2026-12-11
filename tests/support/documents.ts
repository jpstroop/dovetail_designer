import type { Design } from "../../src/core/design/design";
import { parseDocument } from "../../src/core/document/readDocument";

/** The header every design document starts with. */
export const DESIGN_HEADER = { format: "dovetail-design", version: 1 };

/** Reads a design document of the given fields under the header. */
export function readFields(fields: Readonly<Record<string, unknown>>): Design {
  return parseDocument(JSON.stringify({ ...DESIGN_HEADER, ...fields }));
}

/** A design document's fields: the header, a 6″ width unless `fields` give another, and `fields`. */
export function designDocument(
  fields: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  return { ...DESIGN_HEADER, width: "6", ...fields };
}
