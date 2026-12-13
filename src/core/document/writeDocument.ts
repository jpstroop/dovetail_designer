import type { Board } from "../design/design";
import type { Design } from "../design/design";
import type { Joint } from "../joint/joint";
import { keptMiterStyle } from "../joint/joint";
import { miterStyleOf } from "../joint/joint";
import type { JSONObject } from "dtaw-common/core";
import type { JSONValue } from "dtaw-common/core";
import type { Layout } from "../layout/layout";
import type { SpacedLayout } from "../layout/layout";
import type { Units } from "../units/length";
import { lengthText } from "../units/length";
import { formatSlope } from "../units/slope";
import { DOCUMENT_FORMAT } from "./documentFormat";
import { DOCUMENT_SCHEMA } from "./documentFormat";
import { DOCUMENT_VERSION } from "./documentFormat";

type Entry = readonly [string, JSONValue | undefined];

function compact(entries: ReadonlyArray<Entry>): JSONObject {
  return Object.fromEntries(
    entries.flatMap(([key, value]): ReadonlyArray<readonly [string, JSONValue]> =>
      value === undefined ? [] : [[key, value]],
    ),
  );
}

interface LengthWriter {
  readonly length: (length: number) => JSONValue;
  readonly optional: (length: number | undefined) => JSONValue | undefined;
}

function lengthWriter(units: Units): LengthWriter {
  const length = (value: number): JSONValue => {
    const written = lengthText(value, units);
    return units === "mm" ? Number(written) : written;
  };
  return { length, optional: (value) => (value === undefined ? undefined : length(value)) };
}

function board({ thickness, species }: Board, write: LengthWriter): JSONObject | undefined {
  const fields = compact([
    ["thickness", write.optional(thickness)],
    ["species", species],
  ]);
  return Object.keys(fields).length > 0 ? fields : undefined;
}

function joint(value: Joint, write: LengthWriter): JSONObject {
  switch (value.type) {
    case "through":
      return { type: value.type };
    case "half_blind":
      return { type: value.type, lap: write.length(value.lap) };
    case "secret_mitered":
      return compact([
        ["type", value.type],
        ["lap", write.length(value.lap)],
        ["edge", write.optional(value.edge)],
      ]);
    case "mitered":
      return compact([
        ["type", value.type],
        ["top", write.optional(value.top)],
        ["bottom", write.optional(value.bottom)],
        ["miter_style", keptMiterStyle(miterStyleOf(value))],
      ]);
    case "mitered_half_blind":
      return compact([
        ["type", value.type],
        ["top", write.optional(value.top)],
        ["top_style", value.topStyle === undefined ? undefined : keptMiterStyle(value.topStyle)],
        ["bottom", write.optional(value.bottom)],
        [
          "bottom_style",
          value.bottomStyle === undefined ? undefined : keptMiterStyle(value.bottomStyle),
        ],
      ]);
  }
}

function writeSpaced(
  value: SpacedLayout,
  write: LengthWriter,
  own: ReadonlyArray<Entry>,
): JSONObject {
  return compact([
    ["type", value.type],
    ["tails", value.tails],
    ...own,
    ["end_pins", value.endPins],
    ["end_pin_width", write.optional(value.endPinWidth)],
  ]);
}

function layout(value: Layout, write: LengthWriter): JSONObject {
  switch (value.type) {
    case "even":
      return writeSpaced(value, write, [["pin_width", write.optional(value.pinWidth)]]);
    case "graduated":
      return writeSpaced(value, write, [
        ["pin_width", write.optional(value.pinWidth)],
        ["ratio", value.ratio],
      ]);
    case "random":
      return writeSpaced(value, write, [
        ["seed", value.seed],
        ["same_pins", value.samePins],
        ["pin_width", write.optional(value.pinWidth)],
        ["pin_width_min", write.optional(value.pinWidthMin)],
        ["pin_width_max", write.optional(value.pinWidthMax)],
        ["variation", value.variation],
      ]);
    case "custom":
      return compact([
        ["type", value.type],
        ["pin_widths", value.pinWidths.map(write.length)],
        ["tail_weights", value.tailWeights],
      ]);
  }
}

/**
 * A design as a document: the header, its units and every field that was set, lengths written
 * as text in the design's units (numbers for millimeters). A mitered joint's `miter_style` is
 * written only when it isn't the default, `half_pin`.
 */
export function writeDocument(design: Design): JSONObject {
  const write = lengthWriter(design.units);
  return compact([
    ["format", DOCUMENT_FORMAT],
    ["version", DOCUMENT_VERSION],
    ["units", design.units],
    ["width", write.length(design.width)],
    ["slope", design.slope === undefined ? undefined : formatSlope(design.slope)],
    ["proud", write.optional(design.proud)],
    ["chamfer", write.optional(design.chamfer)],
    ["tail_board", board(design.tailBoard, write)],
    ["pin_board", board(design.pinBoard, write)],
    ["joint", joint(design.joint, write)],
    ["layout", layout(design.layout, write)],
  ]);
}

/**
 * A design document as a file's two-space indented JSON text, ready to save, starting with the
 * `$schema` it follows.
 */
export function serializeDocument(design: Design): string {
  const file: JSONObject = { $schema: DOCUMENT_SCHEMA, ...writeDocument(design) };
  return `${JSON.stringify(file, null, 2)}\n`;
}
