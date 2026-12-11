import type { JSX } from "react";
import { FigureShapes } from "./FigureShapes";
import { figureLabel } from "./figureText";
import { viewBoxOf } from "./figureBounds";
import type { LayoutFigure } from "./layoutFigure";

/** A layout figure drawn whole, without zoom or a choice of marking. */
export function LayoutPreview({ figure }: { readonly figure: LayoutFigure }): JSX.Element {
  return (
    <svg
      className="layout-svg layout-preview"
      viewBox={viewBoxOf(figure.box)}
      role="img"
      aria-label={figureLabel(figure)}
    >
      <FigureShapes figure={figure} />
    </svg>
  );
}
