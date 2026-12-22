import { ParseError } from "../parseError";
import type { Units } from "../units/length";
import { parseLength } from "../units/length";
import { plainNumber } from "../units/length";
import { typeableLength } from "../units/length";
import { formatSlope } from "../units/slope";
import { parseSlope } from "../units/slope";

/** A length a question asks for, read and shown in the design's units. */
export type LengthQuantity =
  "width" | "thickness" | "proud" | "chamfer" | "lap" | "miter" | "pinWidth";

/** A whole number a question asks for: a tail count or a random layout's seed. */
export type CountQuantity = "tails" | "seed";

/** A plain number a question asks for: a ratio, a variation or a tail's weight. */
export type PlainQuantity = "ratio" | "variation" | "tailWeight";

/**
 * What a number question asks for, which says how its answer is read and shown: a length, the
 * slope as 1:N, a whole number or a plain number.
 */
export type Quantity = LengthQuantity | CountQuantity | PlainQuantity | "slope";

const WHOLE = /^\s*\d+\s*$/;
const DECIMAL = /^\s*(?:\d+(?:\.\d*)?|\.\d+)\s*$/;

/**
 * Reads typed text as an answer for a quantity: a length such as `3/4`, `1-1/2` or `19mm`, a
 * slope written `1:7`, a whole number, or a plain number such as `1.25`. Throws a
 * {@link ParseError} saying what to enter for text it can't read.
 */
export function readQuantity(quantity: Quantity, text: string, units: Units): number {
  switch (quantity) {
    case "width":
    case "thickness":
    case "proud":
    case "chamfer":
    case "lap":
    case "miter":
    case "pinWidth":
      return parseLength(text, units);
    case "slope":
      return parseSlope(text);
    case "tails":
    case "seed":
      if (!WHOLE.test(text)) {
        throw new ParseError("enter a whole number");
      }
      return Number(text);
    case "ratio":
    case "variation":
    case "tailWeight":
      if (!DECIMAL.test(text)) {
        throw new ParseError("enter a number such as 1.25");
      }
      return Number(text);
  }
}

/**
 * A quantity's value as the fields show it, in characters a keyboard types: a length in the
 * design's units, such as `1 1/2"` or `19 mm`.
 */
export function showQuantity(quantity: Quantity, value: number, units: Units): string {
  switch (quantity) {
    case "width":
    case "thickness":
    case "proud":
    case "chamfer":
    case "lap":
    case "miter":
    case "pinWidth":
      return typeableLength(value, units);
    case "slope":
      return formatSlope(value);
    case "tails":
    case "seed":
      return String(value);
    case "ratio":
    case "variation":
    case "tailWeight":
      return plainNumber(value);
  }
}
