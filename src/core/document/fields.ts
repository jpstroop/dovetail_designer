import { attempt } from "dtaw-common/core";
import { ParseError } from "../parseError";
import { DocumentError } from "./documentError";

/** A JSON object's fields, before they are checked. */
export type Fields = Readonly<Record<string, unknown>>;

/** An object in a document and its path from the document's root, empty for the root itself. */
export interface FieldPlace {
  readonly fields: Fields;
  readonly path: string;
}

/** Reads one value, throwing a {@link ParseError} with a message for one it can't read. */
export type Parse<T> = (value: unknown) => T;

/** The path of a field inside a place. */
export function pathOf(place: FieldPlace, key: string): string {
  return place.path === "" ? key : `${place.path}.${key}`;
}

/** Throws a {@link DocumentError} naming the field at fault. */
export function fail(path: string, message: string): never {
  throw new DocumentError(message, path);
}

/** A value as it is written in JSON, for messages. */
export function shown(value: unknown): string {
  return JSON.stringify(value);
}

/** Whether a value is a JSON object. */
export function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The text of a whole document as an object, or a {@link DocumentError} for anything else. */
export function parseObject(source: string, what: string): FieldPlace {
  const parsed = attempt((): unknown => JSON.parse(source), SyntaxError);
  if (parsed instanceof SyntaxError) {
    throw new DocumentError(`not valid JSON: ${parsed.message}`);
  }
  if (!isFields(parsed)) {
    throw new DocumentError(`${what} must be a JSON object`);
  }
  return { fields: parsed, path: "" };
}

/** Rejects any field of a place not among the known ones. */
export function onlyKnown(place: FieldPlace, known: ReadonlyArray<string>): void {
  for (const key of Object.keys(place.fields)) {
    if (!known.includes(key)) {
      fail(pathOf(place, key), "unknown field");
    }
  }
}

/**
 * Checks the header every document starts with: a format marker and version, after an optional
 * `$schema` naming the document's JSON Schema, which must be text and is otherwise ignored.
 */
export function readHeader(place: FieldPlace, format: string, version: number): void {
  read(place, "$schema", text);
  if (place.fields["format"] !== format) {
    fail(
      pathOf(place, "format"),
      `expected ${shown(format)}, got ${shown(place.fields["format"])}`,
    );
  }
  if (place.fields["version"] !== version) {
    fail(pathOf(place, "version"), `expected ${version}, got ${shown(place.fields["version"])}`);
  }
}

/** An object inside a place, or undefined when it is left out. */
export function inner(place: FieldPlace, key: string): FieldPlace | undefined {
  const value = place.fields[key];
  if (value === undefined) {
    return undefined;
  }
  if (!isFields(value)) {
    return fail(pathOf(place, key), `expected an object, got ${shown(value)}`);
  }
  return { fields: value, path: pathOf(place, key) };
}

function convert<T>(value: unknown, parse: Parse<T>, path: string): T {
  const parsed = attempt(() => parse(value), ParseError);
  return parsed instanceof ParseError ? fail(path, parsed.message) : parsed;
}

/** A field read with `parse`, or undefined when it is left out. */
export function read<T>(place: FieldPlace, key: string, parse: Parse<T>): T | undefined {
  const value = place.fields[key];
  return value === undefined ? undefined : convert(value, parse, pathOf(place, key));
}

/** A field read with `parse` that must be there. */
export function required<T>(place: FieldPlace, key: string, parse: Parse<T>): T {
  return read(place, key, parse) ?? fail(pathOf(place, key), "required");
}

/** A list field, each entry read with `parse`, or undefined when it is left out. */
export function readList<T>(
  place: FieldPlace,
  key: string,
  parse: Parse<T>,
): ReadonlyArray<T> | undefined {
  const value = place.fields[key];
  if (value === undefined) {
    return undefined;
  }
  const path = pathOf(place, key);
  if (!Array.isArray(value)) {
    return fail(path, `expected a list, got ${shown(value)}`);
  }
  return value.map((entry: unknown, index) => convert(entry, parse, `${path}.${index}`));
}

/** A parser for one of `choices`, rejecting anything else with the choices listed. */
export function choice<T extends string>(choices: ReadonlyArray<T>): Parse<T> {
  const names = choices.map(shown);
  const listed = `${names.slice(0, -1).join(", ")} or ${names.slice(-1).join("")}`;
  return (value) => {
    const found = choices.find((item) => item === value);
    if (found === undefined) {
      throw new ParseError(`expected ${listed}, got ${shown(value)}`);
    }
    return found;
  };
}

/** A number field's value, rejecting anything that isn't a number. */
export function number(value: unknown): number {
  if (typeof value !== "number") {
    throw new ParseError(`expected a number, got ${shown(value)}`);
  }
  return value;
}

/** Reads a whole number. */
export function wholeNumber(value: unknown): number {
  if (!Number.isSafeInteger(value)) {
    throw new ParseError(`expected a whole number, got ${shown(value)}`);
  }
  return number(value);
}

/** Reads true or false. */
export function flag(value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw new ParseError(`expected true or false, got ${shown(value)}`);
  }
  return value;
}

/** Reads text. */
export function text(value: unknown): string {
  if (typeof value !== "string") {
    throw new ParseError(`expected text, got ${shown(value)}`);
  }
  return value;
}

/** Reads an object, leaving its fields to be read in turn. */
export function object(value: unknown): Fields {
  if (!isFields(value)) {
    throw new ParseError(`expected an object, got ${shown(value)}`);
  }
  return value;
}
