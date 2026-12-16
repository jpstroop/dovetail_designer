import type { CSSProperties } from "react";
import type { JSX } from "react";
import { CONFIG } from "../../core/config";
import type { LayoutFigure } from "../../core/drawing/layoutFigure";
import { inchLength } from "../../core/print/printPages";
import { printPages } from "../../core/print/printPages";
import type { Units } from "../../core/units/length";
import { DrawnMarkup } from "../drawing/DrawnMarkup";

const SIZES: CSSProperties & Readonly<Record<`--${string}`, string>> = {
  "--print-head": inchLength(CONFIG.print.head),
};

/**
 * The printable layout: the drawing at full size, on one letter page or tiled across several that
 * overlap, with a calibration bar on each page to check the printer's scale and marks to line the
 * pages up. Hidden on screen; the print stylesheet shows only this, with each page's heading as
 * tall as `CONFIG.print.head` and its words running beside the calibration bar, then under it.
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
  const { pages, calibration, calibrationNote } = printPages(figure, lines, units);
  return (
    <section className="print-template" aria-label="Printable layout" style={SIZES}>
      {pages.map((page) => (
        <div className="print-page" key={`${page.tile.row} ${page.tile.column}`}>
          <div className="print-head">
            <div className="calibration-row">
              <DrawnMarkup markup={[calibration]} />
              <p>{calibrationNote}</p>
            </div>
            <h1>{page.title}</h1>
            <p>{page.about}</p>
            <p>{page.placement}</p>
          </div>
          <DrawnMarkup markup={[page.drawing]} />
        </div>
      ))}
    </section>
  );
}
