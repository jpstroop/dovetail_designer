import { CONFIG } from "../config";

const PARTS = CONFIG.numberParts;

/** A number rounded to `CONFIG.numberParts` parts of its unit, short enough to write into SVG or CSS. */
export function shortNumber(value: number): number {
  return Math.round(value * PARTS) / PARTS;
}
