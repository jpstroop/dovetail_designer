import type { ViewName } from "../../core/drawing/viewPlacement";
import { uncapitalize } from "../capitalize";
import type { LayoutFigure } from "./layoutFigure";

function viewPhrase(view: ViewName): ReadonlyArray<string> {
  switch (view) {
    case "face":
      return ["the tail board’s outside face"];
    case "inside":
      return ["the tail board’s inside face"];
    case "pin_end":
      return ["the pin board’s end"];
    case "rebated":
      return ["the rebated ends"];
    case "top_end":
      return ["both ends"];
    case "bottom_end":
      return [];
  }
}

/** Items as a list in prose, the last after `and`, with a comma before it when `serial`. */
export function listed(items: ReadonlyArray<string>, serial: boolean): string {
  return items.join(", ").replace(/, ([^,]+)$/, serial ? ", and $1" : " and $1");
}

/** What a layout figure shows, for its accessible name. */
export function figureLabel(figure: LayoutFigure): string {
  return `Layout of ${listed(figure.views.flatMap(viewPhrase), false)}`;
}

/**
 * A caption for a layout figure: what its views show, then the key to its fills, or for a figure
 * with only the main view, what the fills there are.
 */
export function figureCaption(figure: LayoutFigure): string {
  const keys = listed(
    figure.keys.map((key, index) => (index === 0 ? key : uncapitalize(key))),
    true,
  );
  if (figure.hidden) {
    return (
      "The joint is hidden on both faces, so this is the tail board’s inside face, marked " +
      "after rebating both ends. Beside it are the top and bottom ends " +
      `of the corner and both boards’ rebated ends, drawn apart. ${keys}.`
    );
  }
  if (figure.views.length === 1) {
    return (
      "The tail board’s outside face. The tails are the wood that stays, and the dotted areas " +
      "are the pin board."
    );
  }
  const beside = figure.views.includes("pin_end")
    ? ", the pin board’s end to its right, and at the far right,"
    : ", and at the right,";
  return `The tail board’s outside face${beside} the top and bottom ends of the corner. ${keys}.`;
}
