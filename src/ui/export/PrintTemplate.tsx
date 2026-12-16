import type { CSSProperties } from "react";
import type { JSX } from "react";
import { useMemo } from "react";
import { CONFIG } from "../../core/config";
import type { Marking } from "../../core/drawing/marks";
import type { Fitted } from "../../core/evaluate";
import type { PageOrientation } from "../../core/print/pageFit";
import { inchLength } from "../../core/print/printPage";
import { printPage } from "../../core/print/printPage";
import { DrawnMarkup } from "../drawing/DrawnMarkup";

const { head: HEAD, area: AREA } = CONFIG.print;

function sizesOf(
  orientation: PageOrientation,
): CSSProperties & Readonly<Record<`--${string}`, string>> {
  const { width, height } = AREA[orientation];
  return {
    "--print-head": inchLength(HEAD),
    "--print-width": inchLength(width),
    "--print-height": inchLength(HEAD + height),
  };
}

/**
 * The printable layout: one letter page with a heading that describes the joint and gives the
 * drawing's scale, above the whole drawing. Hidden on screen; the print stylesheet shows only
 * this, with the heading as tall as `CONFIG.print.head` and a landscape page turned sideways on
 * the portrait sheet, so it prints the same whatever paper direction the browser allows.
 */
export function PrintTemplate({
  fitted,
  marking,
}: {
  readonly fitted: Fitted;
  readonly marking: Marking;
}): JSX.Element {
  const { orientation, title, about, scaleNote, drawing } = useMemo(
    () => printPage(fitted, marking),
    [fitted, marking],
  );
  return (
    <section className="print-template" aria-label="Printable layout" style={sizesOf(orientation)}>
      <div className={`print-sheet ${orientation}`}>
        <div className="print-page">
          <div className="print-head">
            <h1>{title}</h1>
            <p>{about}</p>
            <p>{scaleNote}</p>
          </div>
          <DrawnMarkup markup={[drawing]} />
        </div>
      </div>
    </section>
  );
}
