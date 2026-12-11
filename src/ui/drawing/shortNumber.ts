import { UI } from "../uiConfig";

const PARTS = UI.numberParts;

/** A number rounded to `UI.numberParts` parts of its unit, short enough to write into SVG or CSS. */
export function shortNumber(value: number): number {
  return Math.round(value * PARTS) / PARTS;
}
