import type { JSX } from "react";
import { useMemo } from "react";
import { figureMarkup } from "../../core/drawing/figureMarkup";
import type { LayoutFigure } from "../../core/drawing/layoutFigure";
import { DrawnMarkup } from "./DrawnMarkup";

/** The boards' faces and whichever marks a layout figure shows, for drawing inside an `<svg>`. */
export function FigureShapes({ figure }: { readonly figure: LayoutFigure }): JSX.Element {
  const shapes = useMemo(() => figureMarkup(figure), [figure]);
  return <DrawnMarkup markup={shapes} />;
}
