import type { JSX } from "react";
import { CONFIG } from "../../core/config";
import type { Units } from "../../core/units/length";
import { formatLength } from "../../core/units/length";
import { UI } from "../uiConfig";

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

const SIZES = UI.calibration;

/** The length a calibration bar should measure on paper, as shown to people. */
export function calibrationLength(units: Units): string {
  return formatLength((SIZES.bars[units].length / BARS[units].perInch) * CONFIG.inch, units);
}

/** A bar of known length with ticks, to check the printer printed at full size. */
export function Calibration({ units }: { readonly units: Units }): JSX.Element {
  const bar = { ...BARS[units], ...SIZES.bars[units] };
  const s = bar.perInch;
  const left = SIZES.inset * s;
  const drawn = bar.length + 2 * SIZES.inset * s;
  const ticks = Array.from({ length: bar.length / bar.tick + 1 }, (_, index) => index * bar.tick);
  const labels = ticks.filter((value) => value % bar.labelEvery === 0);
  return (
    <svg
      className="calibration"
      width={`${drawn}${bar.unit}`}
      height={`${SIZES.height * s}${bar.unit}`}
      viewBox={`0 0 ${drawn} ${SIZES.height * s}`}
      role="img"
      aria-label={`Calibration bar, ${bar.name}`}
    >
      <rect
        x={left}
        y={SIZES.barTop * s}
        width={bar.length}
        height={SIZES.barHeight * s}
        className="cal-bar"
      />
      {ticks.map((value) => (
        <line
          key={value}
          x1={left + value}
          x2={left + value}
          y1={(SIZES.barTop + SIZES.barHeight) * s}
          y2={(value % bar.labelEvery === 0 ? SIZES.tickEnds.labeled : SIZES.tickEnds.short) * s}
          className="cal-tick"
          strokeWidth={SIZES.tickWidth * s}
        />
      ))}
      {labels.map((value) => (
        <text
          key={value}
          x={left + value}
          y={SIZES.labelBaseline * s}
          className="cal-label"
          textAnchor="middle"
          fontSize={SIZES.fontSize * s}
        >
          {value}
          {bar.mark}
        </text>
      ))}
    </svg>
  );
}
