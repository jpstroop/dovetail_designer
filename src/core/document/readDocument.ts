import { attempt } from "../attempt";
import type { Board } from "../design/design";
import type { Design } from "../design/design";
import { checkFields } from "../design/checkDesign";
import { DesignError } from "../designError";
import type { Joint } from "../joint/joint";
import type { JointType } from "../joint/joint";
import { MITER_STYLES } from "../joint/joint";
import { JOINT_TYPES } from "../joint/joint";
import type { Layout } from "../layout/layout";
import type { LayoutType } from "../layout/layout";
import type { SpacedFields } from "../layout/layout";
import { END_PINS } from "../layout/layout";
import { LAYOUT_TYPES } from "../layout/layout";
import type { Units } from "../units/length";
import { UNITS } from "../units/length";
import { parseLength } from "../units/length";
import { parseSlope } from "../units/slope";
import { DOCUMENT_FORMAT } from "./documentFormat";
import { DOCUMENT_VERSION } from "./documentFormat";

/** A document that can't be read, with a message for the user naming the field at fault. */
export class DocumentError extends Error {
  override readonly name = "DocumentError";
}

type Fields = Readonly<Record<string, unknown>>;

interface Place {
  readonly fields: Fields;
  readonly path: string;
}

type Parse<T> = (value: unknown) => T;

const ROOT_KEYS = [
  "format",
  "version",
  "units",
  "width",
  "slope",
  "proud",
  "chamfer",
  "tail_board",
  "pin_board",
  "joint",
  "layout",
];
const BOARD_KEYS = ["thickness", "species"];
const JOINT_KEYS: Readonly<Record<JointType, ReadonlyArray<string>>> = {
  through: ["type"],
  half_blind: ["type", "lap"],
  mitered: ["type", "top", "bottom", "miter_style"],
  mitered_half_blind: ["type"],
  secret_mitered: ["type", "lap", "edge"],
};
const SPACED_KEYS = ["type", "tails", "end_pins", "end_pin_width"];
const LAYOUT_KEYS: Readonly<Record<LayoutType, ReadonlyArray<string>>> = {
  even: [...SPACED_KEYS, "pin_width"],
  graduated: [...SPACED_KEYS, "pin_width", "ratio"],
  random: [...SPACED_KEYS, "seed", "pin_width_min", "pin_width_max", "variation"],
  custom: ["type", "pin_widths", "tail_weights"],
};

function pathOf(place: Place, key: string): string {
  return place.path === "" ? key : `${place.path}.${key}`;
}

function fail(path: string, message: string): never {
  throw new DocumentError(`${path}: ${message}`);
}

function shown(value: unknown): string {
  return JSON.stringify(value);
}

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKnown(place: Place, known: ReadonlyArray<string>): void {
  for (const key of Object.keys(place.fields)) {
    if (!known.includes(key)) fail(pathOf(place, key), "unknown field");
  }
}

function inner(place: Place, key: string): Place | undefined {
  const value = place.fields[key];
  if (value === undefined) return undefined;
  if (!isFields(value)) return fail(pathOf(place, key), `expected an object, got ${shown(value)}`);
  return { fields: value, path: pathOf(place, key) };
}

function convert<T>(value: unknown, parse: Parse<T>, path: string): T {
  const parsed = attempt(() => parse(value), DesignError);
  return parsed instanceof DesignError ? fail(path, parsed.message) : parsed;
}

function read<T>(place: Place, key: string, parse: Parse<T>): T | undefined {
  const value = place.fields[key];
  return value === undefined ? undefined : convert(value, parse, pathOf(place, key));
}

function required<T>(place: Place, key: string, parse: Parse<T>): T {
  return read(place, key, parse) ?? fail(pathOf(place, key), "required");
}

function readList<T>(place: Place, key: string, parse: Parse<T>): ReadonlyArray<T> | undefined {
  const value = place.fields[key];
  if (value === undefined) return undefined;
  const path = pathOf(place, key);
  if (!Array.isArray(value)) return fail(path, `expected a list, got ${shown(value)}`);
  return value.map((entry: unknown, index) => convert(entry, parse, `${path}.${index}`));
}

function choice<T extends string>(choices: ReadonlyArray<T>): Parse<T> {
  const names = choices.map(shown);
  const listed = `${names.slice(0, -1).join(", ")} or ${names.slice(-1).join("")}`;
  return (value) => {
    const found = choices.find((item) => item === value);
    if (found === undefined) throw new DesignError(`expected ${listed}, got ${shown(value)}`);
    return found;
  };
}

function number(value: unknown): number {
  if (typeof value !== "number") throw new DesignError(`expected a number, got ${shown(value)}`);
  return value;
}

function wholeNumber(value: unknown): number {
  if (!Number.isSafeInteger(value)) {
    throw new DesignError(`expected a whole number, got ${shown(value)}`);
  }
  return number(value);
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new DesignError(`expected text, got ${shown(value)}`);
  return value;
}

function readBoard(root: Place, key: string, length: Parse<number>): Board {
  const place = inner(root, key);
  if (place === undefined) return {};
  onlyKnown(place, BOARD_KEYS);
  return { thickness: read(place, "thickness", length), species: read(place, "species", text) };
}

function readJoint(root: Place, length: Parse<number>): Joint {
  const place = inner(root, "joint");
  if (place === undefined) return { type: "through" };
  const type = required(place, "type", choice(JOINT_TYPES));
  onlyKnown(place, JOINT_KEYS[type]);
  switch (type) {
    case "through":
    case "mitered_half_blind":
      return { type };
    case "half_blind":
      return { type, lap: required(place, "lap", length) };
    case "secret_mitered":
      return { type, lap: required(place, "lap", length), edge: read(place, "edge", length) };
    case "mitered":
      return {
        type,
        top: read(place, "top", length),
        bottom: read(place, "bottom", length),
        miterStyle: read(place, "miter_style", choice(MITER_STYLES)),
      };
  }
}

function readSpaced(place: Place, length: Parse<number>): SpacedFields {
  const tails = read(place, "tails", wholeNumber);
  const endPins = read(place, "end_pins", choice(END_PINS));
  const endPinWidth = read(place, "end_pin_width", length);
  if (endPins === "custom") {
    return {
      tails,
      endPins,
      endPinWidth:
        endPinWidth ?? fail(pathOf(place, "end_pin_width"), 'required when end_pins is "custom"'),
    };
  }
  if (endPinWidth !== undefined) {
    fail(pathOf(place, "end_pin_width"), 'set only when end_pins is "custom"');
  }
  return { tails, endPins };
}

function readLayout(root: Place, length: Parse<number>): Layout {
  const place = inner(root, "layout");
  if (place === undefined) return { type: "even" };
  const type = required(place, "type", choice(LAYOUT_TYPES));
  onlyKnown(place, LAYOUT_KEYS[type]);
  switch (type) {
    case "even":
      return { type, ...readSpaced(place, length), pinWidth: read(place, "pin_width", length) };
    case "graduated":
      return {
        type,
        ...readSpaced(place, length),
        pinWidth: read(place, "pin_width", length),
        ratio: read(place, "ratio", number),
      };
    case "random":
      return {
        type,
        ...readSpaced(place, length),
        seed: read(place, "seed", wholeNumber),
        pinWidthMin: read(place, "pin_width_min", length),
        pinWidthMax: read(place, "pin_width_max", length),
        variation: read(place, "variation", number),
      };
    case "custom":
      return {
        type,
        pinWidths: readList(place, "pin_widths", length) ?? fail("layout.pin_widths", "required"),
        tailWeights: readList(place, "tail_weights", number),
      };
  }
}

function parseJSON(source: string): unknown {
  return JSON.parse(source);
}

function readHeader(place: Place): Units {
  if (place.fields["format"] !== DOCUMENT_FORMAT) {
    fail("format", `expected ${shown(DOCUMENT_FORMAT)}, got ${shown(place.fields["format"])}`);
  }
  if (place.fields["version"] !== DOCUMENT_VERSION) {
    fail("version", `expected ${DOCUMENT_VERSION}, got ${shown(place.fields["version"])}`);
  }
  return read(place, "units", choice(UNITS)) ?? "in";
}

/**
 * Reads a design document. Only `format`, `version` and `width` are required; any other field
 * left out follows its default. Throws a {@link DocumentError} naming the field for text that
 * isn't JSON, an unknown field or type, a value of the wrong type, or a value out of range.
 * Rules between fields, such as a lap thinner than the pin board, are left to evaluation.
 */
export function parseDocument(source: string): Design {
  const parsed = attempt(() => parseJSON(source), SyntaxError);
  if (parsed instanceof SyntaxError) throw new DocumentError(`not valid JSON: ${parsed.message}`);
  if (!isFields(parsed)) throw new DocumentError("a design document must be a JSON object");
  const place: Place = { fields: parsed, path: "" };
  onlyKnown(place, ROOT_KEYS);
  const units = readHeader(place);
  const length: Parse<number> = (value) => parseLength(value, units);
  const design: Design = {
    units,
    width: required(place, "width", length),
    slope: read(place, "slope", parseSlope),
    proud: read(place, "proud", length),
    chamfer: read(place, "chamfer", length),
    tailBoard: readBoard(place, "tail_board", length),
    pinBoard: readBoard(place, "pin_board", length),
    joint: readJoint(place, length),
    layout: readLayout(place, length),
  };
  const problem = attempt(() => {
    checkFields(design);
  }, DesignError);
  if (problem instanceof DesignError) throw new DocumentError(problem.message);
  return design;
}
