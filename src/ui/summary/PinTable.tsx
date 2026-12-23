import type { JSX } from "react";
import type { Summary } from "../../core/summary";
import { SUMMARY_COLUMNS } from "../../core/summary";
import { partName } from "../../core/summary";
import type { SummaryRow } from "../../core/summary";
import type { Units } from "../../core/units/length";
import { formatLength } from "../../core/units/length";

function rowKey(row: SummaryRow): string {
  switch (row.kind) {
    case "pin":
    case "tail":
      return `${row.kind}-${row.number}`;
    case "plainMiter":
      return `plainMiter-${row.edge}`;
  }
}

/**
 * The joint described for marking out: a few lines about it, then every pin and tail from the
 * bottom edge up, any plain miters at the edges included, with where it starts and its width at
 * the baseline and at the end. The table carries its units as a class, so that only millimeters are
 * set in tabular figures: those break up the fractions that some fonts build for inches.
 */
export function PinTable({
  summary,
  units,
}: {
  readonly summary: Summary;
  readonly units: Units;
}): JSX.Element {
  return (
    <div className="pin-table">
      {summary.lines.map((line) => (
        <p key={line} className="summary-line">
          {line}
        </p>
      ))}
      <table className={units} aria-label="Pins and tails">
        <thead>
          <tr>
            {SUMMARY_COLUMNS.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {summary.rows.map((row) => (
            <tr key={rowKey(row)} className={row.kind}>
              <th scope="row">{partName(row)}</th>
              <td>{formatLength(row.from, units)}</td>
              <td>{formatLength(row.baseline, units)}</td>
              <td>{formatLength(row.end, units)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
