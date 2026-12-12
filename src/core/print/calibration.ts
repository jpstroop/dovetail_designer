import { CONFIG } from "../config";
import type { Markup } from "../drawing/markup";
import { markup } from "../drawing/markup";
import type { Units } from "../units/length";
import { formatLength } from "../units/length";

interface Bar {
  /** The bar's units as an SVG unit. */
  readonly unit: Units;
  /** Its units in an inch, to size the rest of the drawing. */
  readonly perInch: number;
  readonly mark: string;
  readonly name: string;
}

const BARS: Readonly<Record<Units, Bar>> = {
  in: { unit: "in", perInch: 1, mark: "″", name: "2 inches" },
  mm: { unit: "mm", perInch: CONFIG.inch, mark: "", name: "50 millimeters" },
};

const SIZES = CONFIG.calibration;

/** The length a calibration bar should measure on paper, as shown to people. */
export function calibrationLength(units: Units): string {
  return formatLength((SIZES.bars[units].length / BARS[units].perInch) * CONFIG.inch, units);
}

/** What to do when the calibration bar doesn't measure what it should, printed beside it. */
export function calibrationNote(units: Units): string {
  return (
    `This bar should measure exactly ${calibrationLength(units)}. If it doesn’t, print at ` +
    "100% (“Actual size”), not “Fit to page”."
  );
}

/**
 * A bar of known length with ticks, to check the printer printed at full size: an `<svg>` sized
 * in the bar's units.
 */
export function calibrationMarkup(units: Units): Markup {
  const bar = { ...BARS[units], ...SIZES.bars[units] };
  const s = bar.perInch;
  const left = SIZES.inset * s;
  const drawn = bar.length + 2 * SIZES.inset * s;
  const ticks = Array.from({ length: bar.length / bar.tick + 1 }, (_, index) => index * bar.tick);
  const labeled = ticks.filter((value) => value % bar.labelEvery === 0);
  return markup(
    "svg",
    {
      class: "calibration",
      width: `${drawn}${bar.unit}`,
      height: `${SIZES.height * s}${bar.unit}`,
      viewBox: `0 0 ${drawn} ${SIZES.height * s}`,
      role: "img",
      "aria-label": `Calibration bar, ${bar.name}`,
    },
    [
      markup("rect", {
        x: left,
        y: SIZES.barTop * s,
        width: bar.length,
        height: SIZES.barHeight * s,
        class: "cal-bar",
      }),
      ...ticks.map((value) =>
        markup("line", {
          x1: left + value,
          x2: left + value,
          y1: (SIZES.barTop + SIZES.barHeight) * s,
          y2: (value % bar.labelEvery === 0 ? SIZES.tickEnds.labeled : SIZES.tickEnds.short) * s,
          class: "cal-tick",
          "stroke-width": SIZES.tickWidth * s,
        }),
      ),
      ...labeled.map((value) =>
        markup(
          "text",
          {
            x: left + value,
            y: SIZES.labelBaseline * s,
            class: "cal-label",
            "text-anchor": "middle",
            "font-size": SIZES.fontSize * s,
          },
          [`${value}${bar.mark}`],
        ),
      ),
    ],
  );
}
