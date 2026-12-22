import { CONFIG } from "../config";
import { ParseError } from "../parseError";
import { roundHalfEven } from "./roundHalfEven";

/** The unit system a design is written and shown in. */
export type Units = (typeof UNITS)[number];

/** Every unit system, the default first. */
export const UNITS = ["in", "mm"] as const;

const TEXT =
  /^\s*(?:(?:(\d+)(?:\s*-\s*|\s+))?(\d+)\s*[/⁄]\s*(\d+)|(\d+(?:\.\d+)?))\s*(mm|in|"|″)?\s*$/;
const INCH_PARTS = CONFIG.shownParts.in;
const MILLIMETER_PARTS = CONFIG.shownParts.mm;

/** Millimeters in one of the given unit. */
export function millimetersPer(units: Units): number {
  return units === "in" ? CONFIG.inch : 1;
}

function unitOf(suffix: string | undefined, units: Units): Units {
  if (suffix === undefined) {
    return units;
  }
  return suffix === "mm" ? "mm" : "in";
}

function readText(text: string, units: Units): number {
  const match = TEXT.exec(text);
  if (match === null) {
    throw new ParseError(
      `cannot read ${JSON.stringify(text)} as a length; use forms like 0.75, 3⁄4 or 1-1⁄2`,
    );
  }
  const [, whole, num, den, number, suffix] = match;
  let amount: number;
  if (number !== undefined) {
    amount = Number(number);
  } else {
    const denominator = Number(den);
    if (denominator === 0) {
      throw new ParseError(`cannot read ${JSON.stringify(text)} as a length: zero denominator`);
    }
    amount = Number(whole ?? 0) + Number(num) / denominator;
  }
  return amount * millimetersPer(unitOf(suffix, units));
}

/**
 * Reads a length, in millimeters, from a number in the given units or from text such as `0.75`,
 * `3/4`, `1-1/2`, `1 1/2`, `3⁄8″` or `19mm`; a unit in the text overrides `units`. Throws a
 * {@link ParseError} for anything else, or a negative or infinite length.
 */
export function parseLength(value: unknown, units: Units): number {
  let millimeters: number;
  if (typeof value === "number") {
    millimeters = value * millimetersPer(units);
  } else if (typeof value === "string") {
    millimeters = readText(value, units);
  } else {
    throw new ParseError(`expected a length such as 0.75 or "3/4", got ${JSON.stringify(value)}`);
  }
  if (!Number.isFinite(millimeters) || millimeters < 0) {
    const shown = typeof value === "number" ? String(value) : JSON.stringify(value);
    throw new ParseError(`a length must be finite and not negative, got ${shown}`);
  }
  return millimeters;
}

function stepsPer(units: Units): number {
  return units === "in" ? INCH_PARTS / CONFIG.inch : MILLIMETER_PARTS;
}

/** Rounds to the nearest size {@link formatLength} shows exactly: 1⁄64″ or 0.1 mm. */
export function roundedNearest(millimeters: number, units: Units): number {
  const steps = stepsPer(units);
  return roundHalfEven(millimeters * steps) / steps;
}

/** Rounds up to the next size {@link formatLength} shows exactly: 1⁄64″ or 0.1 mm. */
export function roundedUp(millimeters: number, units: Units): number {
  const steps = stepsPer(units);
  return Math.ceil(millimeters * steps - CONFIG.sameLength) / steps;
}

/** Rounds down to the size below that {@link formatLength} shows exactly: 1⁄64″ or 0.1 mm. */
export function roundedDown(millimeters: number, units: Units): number {
  const steps = stepsPer(units);
  return Math.floor(millimeters * steps + CONFIG.sameLength) / steps;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

interface Fraction {
  readonly whole: number;
  readonly numerator: number;
  readonly denominator: number;
  readonly exact: boolean;
}

function finiteOnly(millimeters: number): void {
  if (!Number.isFinite(millimeters)) {
    throw new RangeError(`cannot show ${millimeters} as a length`);
  }
}

function sixtyFourths(millimeters: number): Fraction {
  const inches = millimeters / CONFIG.inch;
  const whole = Math.trunc(inches);
  const part = inches - whole;
  const count = roundHalfEven(part * INCH_PARTS);
  const remainder = count % INCH_PARTS;
  const divisor = gcd(remainder, INCH_PARTS);
  return {
    whole: whole + (count - remainder) / INCH_PARTS,
    numerator: remainder / divisor,
    denominator: INCH_PARTS / divisor,
    exact: Math.abs(count / INCH_PARTS - part) < CONFIG.sameLength,
  };
}

/** A number in its shortest form, without floating-point noise: `150`, `6.5`, `19.05`. */
export function plainNumber(value: number): string {
  return String(Number(value.toPrecision(10)));
}

interface Notation {
  readonly gap: string;
  readonly slash: string;
  readonly inchMark: string;
}

const DISPLAYED: Notation = { gap: " ", slash: "⁄", inchMark: "″" };
const TYPED: Notation = { gap: " ", slash: "/", inchMark: '"' };
const WRITTEN: Notation = { gap: "-", slash: "/", inchMark: "" };

function inchText(
  { whole, numerator, denominator }: Fraction,
  { gap, slash, inchMark }: Notation,
): string {
  if (numerator === 0) {
    return `${whole}${inchMark}`;
  }
  const fraction = `${numerator}${slash}${denominator}${inchMark}`;
  return whole === 0 ? fraction : `${whole}${gap}${fraction}`;
}

function roundedText(millimeters: number, units: Units, notation: Notation): string {
  finiteOnly(millimeters);
  if (units === "mm") {
    const tenths = roundHalfEven(millimeters * MILLIMETER_PARTS) / MILLIMETER_PARTS;
    return `${Number.isFinite(tenths) ? tenths : millimeters} mm`;
  }
  const fraction = sixtyFourths(millimeters);
  return `${fraction.exact ? "" : "~"}${inchText(fraction, notation)}`;
}

/**
 * A length for people: inches to the nearest 1⁄64, marked `~` when rounded (`1 1⁄2″`, `~3⁄16″`,
 * `0″`); millimeters to 0.1 (`12.7 mm`, `18 mm`). Throws a `RangeError` for a length that isn't
 * finite, which is a bug and not a problem with the design.
 */
export function formatLength(millimeters: number, units: Units): string {
  return roundedText(millimeters, units, DISPLAYED);
}

/**
 * A length for a text box: as {@link formatLength} shows it, but only in characters a keyboard
 * types (`1 1/2"`, `~3/16"`, `0"`, `12.7 mm`). Throws a `RangeError` for a length that isn't
 * finite.
 */
export function typeableLength(millimeters: number, units: Units): string {
  return roundedText(millimeters, units, TYPED);
}

/**
 * A length as text that {@link parseLength} reads back exactly: `3/4`, `1-1/2` or `6` in inches,
 * or millimeters with their unit when the length isn't a whole number of 64ths; `19.05` in
 * millimeters. Throws a `RangeError` for a length that isn't finite.
 */
export function lengthText(millimeters: number, units: Units): string {
  finiteOnly(millimeters);
  if (units === "mm") {
    return plainNumber(millimeters);
  }
  const fraction = sixtyFourths(millimeters);
  return fraction.exact ? inchText(fraction, WRITTEN) : `${plainNumber(millimeters)}mm`;
}
