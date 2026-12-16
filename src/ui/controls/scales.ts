import type { Quantity } from "../../core/questions/quantity";
import { readQuantity } from "../../core/questions/quantity";
import { showQuantity } from "../../core/questions/quantity";
import type { Units } from "../../core/units/length";
import { millimetersPer } from "../../core/units/length";
import type { SliderRange } from "./sliders";
import { SLIDERS } from "./sliders";

/** How a numeric field is shown, read back from text and moved along its slider. */
export interface Scale {
  readonly range: SliderRange;
  readonly toSlider: (value: number) => number;
  readonly fromSlider: (position: number) => number;
  readonly format: (value: number) => string;
  /** Reads typed text; throws a `ParseError` for text it can't read. */
  readonly parse: (text: string) => number;
}

function same(value: number): number {
  return value;
}

/**
 * The scale of a quantity's field: its slider's range, and its text as the core reads and shows
 * it. A length slides in the design's units, fractions of an inch or millimeters.
 */
export function scaleOf(quantity: Quantity, units: Units): Scale {
  const format = (value: number): string => showQuantity(quantity, value, units);
  const parse = (text: string): number => readQuantity(quantity, text, units);
  switch (quantity) {
    case "width":
    case "thickness":
    case "proud":
    case "chamfer":
    case "lap":
    case "miter":
    case "pinWidth": {
      const per = millimetersPer(units);
      return {
        range: SLIDERS[quantity][units],
        toSlider: (value) => value / per,
        fromSlider: (position) => position * per,
        format,
        parse,
      };
    }
    case "slope":
    case "tails":
    case "seed":
    case "ratio":
    case "variation":
    case "tailWeight":
      return { range: SLIDERS[quantity], toSlider: same, fromSlider: same, format, parse };
  }
}
