import type { JSX } from "react";
import type { Summary } from "../../core/summary";
import type { SummaryRow } from "../../core/summary";
import type { Units } from "../../core/units/length";
import { formatLength } from "../../core/units/length";

function rowName({ kind, number }: SummaryRow): string {
  switch (kind) {
    case "pin":
      return `Pin ${number}`;
    case "tail":
      return `Tail ${number}`;
    case "miter":
      return number === 1 ? "Bottom miter" : "Top miter";
  }
}

/**
 * The joint described for marking out: a few lines about it, then every pin and tail from the
 * bottom edge up, any plain miters at the edges included, with where it starts and its width at
 * the baseline and at the end.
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
      <table aria-label="Pins and tails">
        <thead>
          <tr>
            <th scope="col">Part</th>
            <th scope="col">From the bottom edge</th>
            <th scope="col">At the baseline</th>
            <th scope="col">At the end</th>
          </tr>
        </thead>
        <tbody>
          {summary.rows.map((row) => (
            <tr key={`${row.kind}-${row.number}`} className={row.kind}>
              <th scope="row">{rowName(row)}</th>
              <td>{formatLength(row.from, units)}</td>
              <td>{formatLength(row.baseline, units)}</td>
              <td>{formatLength(row.end, units)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">
        Widths are at the baseline and at the end of the tail board: a pin’s end is its narrow face,
        a tail’s end its wide one.
      </p>
    </div>
  );
}
