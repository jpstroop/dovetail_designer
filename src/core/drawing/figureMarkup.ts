import { CONFIG } from "../config";
import type { LayoutFigure } from "./layoutFigure";
import type { Label } from "./marks";
import type { Marks } from "./marks";
import { EMPTY_MARKS } from "./marks";
import type { Markup } from "./markup";
import { markup } from "./markup";

const {
  outlineWidth: OUTLINE_WIDTH,
  hatchWidth: HATCH_WIDTH,
  hiddenDashes: HIDDEN_DASHES,
  slopedLighten: SLOPED_LIGHTEN,
} = CONFIG.figure;

function labelMarkup(label: Label, fontSize: number): Markup {
  return markup(
    "text",
    {
      class: label.onWood ? "mark-text on-wood" : "mark-text",
      transform: `translate(${label.x} ${label.y}) rotate(${label.angle})`,
      "text-anchor": label.anchor,
      dy: "0.35em",
      "font-size": fontSize,
    },
    [label.text],
  );
}

function marksGroup(className: string, marks: Marks, figure: LayoutFigure): Markup {
  return markup("g", { class: className }, [
    ...marks.lines.map((d) =>
      markup("path", { class: "mark-line", d, "stroke-width": figure.lineWidth }),
    ),
    ...marks.arrows.map((d) => markup("path", { class: "mark-arrow", d })),
    ...marks.labels.map((label) => labelMarkup(label, figure.fontSize)),
  ]);
}

function faces(className: string, fill: string, paths: ReadonlyArray<string>): Markup {
  return markup(
    "g",
    { class: className, fill, "stroke-width": OUTLINE_WIDTH },
    paths.map((d) => markup("path", { d })),
  );
}

function pinArea(figure: LayoutFigure): ReadonlyArray<Markup> {
  if (figure.dotted.length === 0) {
    return [];
  }
  const labels =
    figure.lapLabels.length > 0
      ? [marksGroup("lap-labels", { ...EMPTY_MARKS, labels: figure.lapLabels }, figure)]
      : [];
  return [
    markup("g", { class: "pin-area" }, [
      ...figure.dotted.map((d) =>
        markup("path", { class: "pin-outline", d, fill: "none", "stroke-width": OUTLINE_WIDTH }),
      ),
      markup("path", { class: "stipple", d: figure.dots }),
      ...labels,
    ]),
  ];
}

function hiddenLines({ hiddenLines: d }: LayoutFigure): ReadonlyArray<Markup> {
  if (d === "") {
    return [];
  }
  return [
    markup("g", { class: "hidden-lines", fill: "none", "stroke-width": OUTLINE_WIDTH }, [
      markup("path", { class: "hidden-backing", d }),
      markup("path", { class: "hidden-dashes", d, "stroke-dasharray": HIDDEN_DASHES }),
    ]),
  ];
}

function sloped(figure: LayoutFigure): ReadonlyArray<Markup> {
  if (figure.hatched.length === 0) {
    return [];
  }
  return [
    markup("g", { class: "sloped" }, [
      ...figure.hatched.map((d) =>
        markup("path", { class: "sloped-face", d, "fill-opacity": SLOPED_LIGHTEN }),
      ),
      markup("path", {
        class: "hatching",
        d: figure.hatching,
        fill: "none",
        "stroke-width": HATCH_WIDTH,
      }),
    ]),
  ];
}

/**
 * The boards' faces and whichever marks a layout figure shows, as the elements to draw inside an
 * `<svg>` whose view box is the figure's box. Classes name each part for a stylesheet to color.
 */
export function figureMarkup(figure: LayoutFigure): ReadonlyArray<Markup> {
  return [
    faces("tail-board", figure.tailColor, figure.tails),
    faces("pin-board", figure.pinColor, figure.pins),
    ...pinArea(figure),
    ...hiddenLines(figure),
    ...sloped(figure),
    ...(figure.titles.length > 0
      ? [marksGroup("view-titles", { ...EMPTY_MARKS, labels: figure.titles }, figure)]
      : []),
    ...(figure.marking === "none" ? [] : [marksGroup(figure.marking, figure.marks, figure)]),
  ];
}
