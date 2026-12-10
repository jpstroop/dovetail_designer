import { DesignError } from "../../core/designError";
import type { Units } from "../../core/units/length";
import { formatLength } from "../../core/units/length";
import { millimetersPer } from "../../core/units/length";
import { parseLength } from "../../core/units/length";
import { plainNumber } from "../../core/units/length";
import { formatSlope } from "../../core/units/slope";
import { parseSlope } from "../../core/units/slope";
import type { LengthRanges } from "./sliders";
import type { SliderRange } from "./sliders";

/** How a numeric field is shown, read back from text and moved along its slider. */
export interface Scale {
  readonly range: SliderRange;
  readonly toSlider: (value: number) => number;
  readonly fromSlider: (position: number) => number;
  readonly format: (value: number) => string;
  /** Reads typed text; throws a {@link DesignError} for text it can't read. */
  readonly parse: (text: string) => number;
}

const WHOLE = /^\s*\d+\s*$/;
const DECIMAL = /^\s*(?:\d+(?:\.\d*)?|\.\d+)\s*$/;

function same(value: number): number {
  return value;
}

/** A length in the design's units: fractions of an inch or millimeters. */
export function lengthScale(units: Units, ranges: LengthRanges): Scale {
  const per = millimetersPer(units);
  return {
    range: ranges[units],
    toSlider: (value) => value / per,
    fromSlider: (position) => position * per,
    format: (value) => formatLength(value, units),
    parse: (text) => parseLength(text, units),
  };
}

/** A whole number, such as a tail count or a seed. */
export function countScale(range: SliderRange): Scale {
  return {
    range,
    toSlider: same,
    fromSlider: same,
    format: String,
    parse: (text): number => {
      if (!WHOLE.test(text)) {
        throw new DesignError("enter a whole number");
      }
      return Number(text);
    },
  };
}

/** A plain number, such as a ratio or a weight. */
export function numberScale(range: SliderRange): Scale {
  return {
    range,
    toSlider: same,
    fromSlider: same,
    format: plainNumber,
    parse: (text): number => {
      if (!DECIMAL.test(text)) {
        throw new DesignError("enter a number such as 1.25");
      }
      return Number(text);
    },
  };
}

/** A slope, shown as 1:N and moved along its slider by N. */
export function slopeScale(range: SliderRange): Scale {
  return { range, toSlider: same, fromSlider: same, format: formatSlope, parse: parseSlope };
}
