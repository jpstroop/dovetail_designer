import { CONFIG } from "../config";
import { figureMarkup } from "../drawing/figureMarkup";
import { figureLabel } from "../drawing/figureText";
import { viewBoxOf } from "../drawing/figureBounds";
import type { LayoutFigure } from "../drawing/layoutFigure";
import type { Markup } from "../drawing/markup";
import { markup } from "../drawing/markup";
import { markupText } from "../drawing/markup";

const { ink, label, guide, light } = CONFIG.print.colors;

/** The print stylesheet's rules for the drawing, the calibration bar and the alignment marks. */
export const PRINT_STYLE = [
  `text{font-family:${CONFIG.print.font}}`,
  `.mark-line{fill:none;stroke:${ink};stroke-linecap:round}`,
  `.mark-arrow,.mark-text{fill:${ink}}`,
  `.mark-text.on-wood{paint-order:stroke;stroke:${light};stroke-width:0.3em;stroke-linejoin:round}`,
  ".view-titles .mark-text{font-weight:600}",
  `.tail-board,.pin-board,.pin-outline,.hidden-dashes,.hatching{stroke:${ink}}`,
  `.stipple{fill:${ink}}`,
  `.hidden-backing{stroke:${light}}`,
  `.sloped-face{fill:${light}}`,
  `.alignment{fill:none;stroke:${guide}}`,
  ".alignment .seam{stroke-dasharray:2 2}",
  `.cal-bar{fill:${ink}}`,
  `.cal-tick{stroke:${ink}}`,
  `.cal-label{fill:${label}}`,
].join("");

/**
 * An `<svg>` written out as an SVG file of its own, colored as the layout prints: with its
 * namespace, and the print stylesheet's rules inside it.
 */
export function standaloneSvg(root: Markup): string {
  return markupText({
    ...root,
    attributes: { xmlns: "http://www.w3.org/2000/svg", ...root.attributes },
    content: [markup("style", {}, [PRINT_STYLE]), ...root.content],
  });
}

/**
 * A layout figure as an SVG file at full size, sized in millimeters, whole on one sheet however
 * big it is, and colored as the layout prints.
 */
export function layoutSvg(figure: LayoutFigure): string {
  const { box } = figure;
  return standaloneSvg(
    markup(
      "svg",
      {
        width: `${box.width}mm`,
        height: `${box.height}mm`,
        viewBox: viewBoxOf(box),
        role: "img",
        "aria-label": figureLabel(figure),
      },
      figureMarkup(figure),
    ),
  );
}
