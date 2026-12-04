import type { JSX } from "react";
import type { Units } from "../../core/units/length";

interface Bar {
  /** The bar's length, in its own units. */
  readonly length: number;
  /** The bar's units as an SVG unit. */
  readonly unit: "in" | "mm";
  /** Its units in an inch, to size the rest of the drawing. */
  readonly perInch: number;
  readonly tick: number;
  readonly labelEvery: number;
  readonly mark: string;
  readonly name: string;
}

const BARS: Readonly<Record<Units, Bar>> = {
  in: { length: 2, unit: "in", perInch: 1, tick: 0.25, labelEvery: 1, mark: "″", name: "2 inches" },
  mm: {
    length: 50,
    unit: "mm",
    perInch: 25.4,
    tick: 5,
    labelEvery: 10,
    mark: "",
    name: "50 millimeters",
  },
};

/** The length a calibration bar should measure on paper, as shown to people. */
export function calibrationLength(units: Units): string {
  return units === "in" ? "2″" : "50 mm";
}

/** A bar of known length with ticks, to check the printer printed at full size. */
export function Calibration({ units }: { readonly units: Units }): JSX.Element {
  const bar = BARS[units];
  const s = bar.perInch;
  const ticks = Array.from({ length: bar.length / bar.tick + 1 }, (_, index) => index * bar.tick);
  const labels = ticks.filter((value) => value % bar.labelEvery === 0);
  return (
    <svg
      className="calibration"
      width={`${bar.length + 0.2 * s}${bar.unit}`}
      height={`${0.45 * s}${bar.unit}`}
      viewBox={`0 0 ${bar.length + 0.2 * s} ${0.45 * s}`}
      role="img"
      aria-label={`Calibration bar, ${bar.name}`}
    >
      <rect x={0.1 * s} y={0.05 * s} width={bar.length} height={0.08 * s} className="cal-bar" />
      {ticks.map((value) => (
        <line
          key={value}
          x1={0.1 * s + value}
          x2={0.1 * s + value}
          y1={0.13 * s}
          y2={(value % bar.labelEvery === 0 ? 0.3 : 0.2) * s}
          className="cal-tick"
          strokeWidth={0.01 * s}
        />
      ))}
      {labels.map((value) => (
        <text
          key={value}
          x={0.1 * s + value}
          y={0.42 * s}
          className="cal-label"
          textAnchor="middle"
          fontSize={0.1 * s}
        >
          {value}
          {bar.mark}
        </text>
      ))}
    </svg>
  );
}
