import { attempt } from "dtaw-common/core";
import { CONFIG } from "../config";
import type { Board } from "../design/design";
import type { Design } from "../design/design";
import { checkFields } from "../design/checkDesign";
import { DesignError } from "../design/designError";
import { joinPath } from "../fieldProblem";
import type { Joint } from "../joint/joint";
import type { JointType } from "../joint/joint";
import type { MiterStyle } from "../joint/joint";
import { MITER_STYLES } from "../joint/joint";
import { JOINT_TYPES } from "../joint/joint";
import type { Layout } from "../layout/layout";
import type { LayoutType } from "../layout/layout";
import type { SpacedFields } from "../layout/layout";
import { END_PINS } from "../layout/layout";
import { LAYOUT_TYPES } from "../layout/layout";
import { UNITS } from "../units/length";
import { parseLength } from "../units/length";
import { parseSlope } from "../units/slope";
import { DOCUMENT_FORMAT } from "./documentFormat";
import { DOCUMENT_VERSION } from "./documentFormat";
import { DocumentError } from "./documentError";
import type { Parse } from "./fields";
import type { FieldPlace } from "./fields";
import { choice } from "./fields";
import { fail } from "./fields";
import { flag } from "./fields";
import { inner } from "./fields";
import { number } from "./fields";
import { onlyKnown } from "./fields";
import { parseObject } from "./fields";
import { pathOf } from "./fields";
import { read } from "./fields";
import { readHeader } from "./fields";
import { readList } from "./fields";
import { required } from "./fields";
import { text } from "./fields";
import { wholeNumber } from "./fields";

const ROOT_KEYS: ReadonlyArray<string> = [
  "$schema",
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
const BOARD_KEYS: ReadonlyArray<string> = ["thickness", "species"];
const JOINT_KEYS: Readonly<Record<JointType, ReadonlyArray<string>>> = {
  through: ["type"],
  half_blind: ["type", "lap"],
  mitered: ["type", "top", "bottom", "miter_style"],
  mitered_half_blind: ["type", "top", "top_style", "bottom", "bottom_style"],
  secret_mitered: ["type", "lap", "edge"],
};
const SPACED_KEYS: ReadonlyArray<string> = ["type", "tails", "end_pins", "end_pin_width"];
const LAYOUT_KEYS: Readonly<Record<LayoutType, ReadonlyArray<string>>> = {
  even: [...SPACED_KEYS, "pin_width"],
  graduated: [...SPACED_KEYS, "pin_width", "ratio"],
  random: [
    ...SPACED_KEYS,
    "seed",
    "same_pins",
    "pin_width",
    "pin_width_min",
    "pin_width_max",
    "variation",
  ],
  custom: ["type", "pin_widths", "tail_weights"],
};

function readBoard(root: FieldPlace, key: string, length: Parse<number>): Board {
  const place = inner(root, key);
  if (place === undefined) {
    return {};
  }
  onlyKnown(place, BOARD_KEYS);
  return { thickness: read(place, "thickness", length), species: read(place, "species", text) };
}

function endStyle(place: FieldPlace, edge: "top" | "bottom"): MiterStyle | undefined {
  const style = read(place, `${edge}_style`, choice(MITER_STYLES));
  if (style !== undefined && place.fields[edge] === undefined) {
    fail(pathOf(place, `${edge}_style`), `set only with ${edge}`);
  }
  return style;
}

function readJoint(root: FieldPlace, length: Parse<number>): Joint {
  const place = inner(root, "joint");
  if (place === undefined) {
    return { type: "through" };
  }
  const type = required(place, "type", choice(JOINT_TYPES));
  onlyKnown(place, JOINT_KEYS[type]);
  switch (type) {
    case "through":
      return { type };
    case "half_blind":
      return { type, lap: required(place, "lap", length) };
    case "secret_mitered":
      return { type, lap: required(place, "lap", length), edge: read(place, "edge", length) };
    case "mitered_half_blind":
      return {
        type,
        top: read(place, "top", length),
        bottom: read(place, "bottom", length),
        topStyle: endStyle(place, "top"),
        bottomStyle: endStyle(place, "bottom"),
      };
    case "mitered":
      return {
        type,
        top: read(place, "top", length),
        bottom: read(place, "bottom", length),
        miterStyle: read(place, "miter_style", choice(MITER_STYLES)),
      };
  }
}

function readSpaced(place: FieldPlace, length: Parse<number>): SpacedFields {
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

function readLayout(root: FieldPlace, length: Parse<number>): Layout {
  const place = inner(root, "layout");
  if (place === undefined) {
    return { type: "even" };
  }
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
        samePins: read(place, "same_pins", flag),
        pinWidth: read(place, "pin_width", length),
        pinWidthMin: read(place, "pin_width_min", length),
        pinWidthMax: read(place, "pin_width_max", length),
        variation: read(place, "variation", number),
      };
    case "custom":
      return {
        type,
        pinWidths:
          readList(place, "pin_widths", length) ?? fail(pathOf(place, "pin_widths"), "required"),
        tailWeights: readList(place, "tail_weights", number),
      };
  }
}

/**
 * Reads a design document's object at the given place. Only `format`, `version` and `width` are
 * required; any other field left out follows its default. Throws a {@link DocumentError} naming
 * the field for an unknown field or type, a value of the wrong type, or a value out of range.
 * Rules between fields, such as a lap thinner than the pin board, are left to evaluation.
 */
export function readDesign(place: FieldPlace): Design {
  onlyKnown(place, ROOT_KEYS);
  readHeader(place, DOCUMENT_FORMAT, DOCUMENT_VERSION);
  const units = read(place, "units", choice(UNITS)) ?? CONFIG.units;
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
  if (problem instanceof DesignError) {
    throw new DocumentError(problem.message, joinPath(place.path, problem.field));
  }
  return design;
}

/**
 * Reads a design document's text, as {@link readDesign} does, throwing a {@link DocumentError}
 * also for text that isn't JSON or isn't an object.
 */
export function parseDocument(source: string): Design {
  return readDesign(parseObject(source, "a design document"));
}
