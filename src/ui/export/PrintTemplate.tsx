import type { CSSProperties } from "react";
import type { JSX } from "react";
import type { Units } from "../../core/units/length";
import { FigureShapes } from "../drawing/FigureShapes";
import { viewBoxOf } from "../drawing/FigureShapes";
import type { LayoutFigure } from "../drawing/layoutFigure";
import { UI } from "../uiConfig";
import { Calibration } from "./Calibration";
import { calibrationLength } from "./Calibration";
import type { AlignmentMarks } from "./printTiles";
import { printTiles } from "./printTiles";

const MM_PER_INCH = 25.4;
const CROSS = 4;

function inches(millimeters: number): string {
  return `${Math.round((millimeters / MM_PER_INCH) * 10000) / 10000}in`;
}

const PAGE_RULE = `@page { size: ${UI.print.sheet.name}; margin: ${inches(UI.print.margin)}; }`;

const SIZES: CSSProperties & Readonly<Record<`--${string}`, string>> = {
  "--print-head": inches(UI.print.head),
};

function Alignment({
  marks,
  lineWidth,
}: {
  readonly marks: AlignmentMarks;
  readonly lineWidth: number;
}): JSX.Element {
  return (
    <g className="alignment" strokeWidth={lineWidth}>
      {marks.lines.map(([x1, y1, x2, y2]) => (
        <line key={`${x1} ${y1}`} className="seam" x1={x1} y1={y1} x2={x2} y2={y2} />
      ))}
      {marks.crosses.map(([x, y]) => (
        <path
          key={`${x} ${y}`}
          className="cross"
          d={`M ${x - CROSS},${y} L ${x + CROSS},${y} M ${x},${y - CROSS} L ${x},${y + CROSS}`}
        />
      ))}
    </g>
  );
}

/**
 * The printable layout: the drawing at full size, on one letter page or tiled across several that
 * overlap, with a calibration bar on each page to check the printer's scale and marks to line the
 * pages up. Hidden on screen; the print stylesheet shows only this, on pages sized and with a
 * heading as tall as `UI.print` gives.
 */
export function PrintTemplate({
  figure,
  lines,
  units,
}: {
  readonly figure: LayoutFigure;
  /** Lines describing the joint, shown on each page. */
  readonly lines: ReadonlyArray<string>;
  readonly units: Units;
}): JSX.Element {
  const tiling = printTiles(figure.box);
  const pages = tiling.tiles.length;
  return (
    <section className="print-template" aria-label="Printable layout" style={SIZES}>
      <style>{PAGE_RULE}</style>
      {tiling.tiles.map((tile, index) => (
        <div className="print-page" key={`${tile.row} ${tile.column}`}>
          <div className="print-head">
            <div>
              <h1>Dovetail layout</h1>
              <p>{lines.join(". ")}.</p>
              <p>
                {pages === 1
                  ? "Full size."
                  : `Full size, page ${index + 1} of ${pages}: row ${tile.row + 1}, ` +
                    `column ${tile.column + 1} of ${tiling.rows} by ${tiling.columns}. ` +
                    "Lay each page over the next so the crosses meet, then tape them together."}
              </p>
            </div>
            <div className="calibration-row">
              <Calibration units={units} />
              <p>
                This bar should measure exactly {calibrationLength(units)}. If it doesn’t, print at
                100% (“Actual size”), not “Fit to page”.
              </p>
            </div>
          </div>
          <svg
            className="print-tile"
            width={inches(tile.box.width)}
            height={inches(tile.box.height)}
            viewBox={viewBoxOf(tile.box)}
            role="img"
            aria-label={pages === 1 ? "Full-size layout" : `Full-size layout, page ${index + 1}`}
          >
            <FigureShapes figure={figure} />
            {pages > 1 && <Alignment marks={tiling.marks} lineWidth={figure.lineWidth} />}
          </svg>
        </div>
      ))}
    </section>
  );
}
