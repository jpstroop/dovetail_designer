import { CONFIG } from "../config";
import { drawingPlans } from "../drawing/drawingPlans";
import type { LayoutFigure } from "../drawing/layoutFigure";
import { layoutFigure } from "../drawing/layoutFigure";
import type { Marking } from "../drawing/marks";
import type { Fitted } from "../evaluate";
import type { PageFit } from "./pageFit";
import { pageFit } from "./pageFit";

/** A layout figure as it prints, and how it goes on the page. */
export interface PrintFigure extends PageFit {
  readonly figure: LayoutFigure;
}

const { leastText: LEAST, textRoom: ROOM, textTries: TRIES } = CONFIG.print;

function placed(figure: LayoutFigure): PrintFigure {
  return { figure, ...pageFit(figure.box) };
}

function readable({ figure, scale }: PrintFigure): boolean {
  return scale === 1 || figure.fontSize * scale >= LEAST;
}

/**
 * The layout figure to print. One that fits at full size is the screen's, and so is a shrunk one
 * whose text still prints at least `CONFIG.print.leastText` high. Otherwise the drawing is laid out
 * again with larger text, and the room that takes, until its text prints that high. Larger text
 * makes a larger drawing, which shrinks more, so each try sizes the text for the last one's scale.
 * A joint with too much text for one page at that height, far more than the app's sliders allow,
 * prints as the screen draws it.
 */
export function printFigure(fitted: Fitted, marking: Marking): PrintFigure {
  const usual = placed(layoutFigure(fitted, marking));
  let print = usual;
  for (let tries = 0; tries < TRIES && !readable(print); tries += 1) {
    const fontSize = (LEAST * ROOM) / print.scale;
    const plans = drawingPlans(fitted.design, fitted, fitted.sections, fontSize);
    print = placed(layoutFigure(plans, marking));
  }
  return readable(print) ? print : usual;
}
