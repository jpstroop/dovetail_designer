import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { figureMarkup } from "../../../src/core/drawing/figureMarkup";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { Marking } from "../../../src/core/drawing/marks";
import type { Markup } from "../../../src/core/drawing/markup";
import type { Design } from "../../../src/core/design/design";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

function shapes(design: Design, marking: Marking): ReadonlyArray<Markup> {
  const fitted = fittedOf(design);
  return figureMarkup(layoutFigure(fitted, marking));
}

function classes(items: ReadonlyArray<Markup | string>): ReadonlyArray<string | number> {
  return items.flatMap((item) =>
    typeof item === "string" ? [] : [item.attributes["class"] ?? item.tag],
  );
}

function group(items: ReadonlyArray<Markup>, name: string): Markup {
  const found = items.find((item) => item.attributes["class"] === name);
  if (found === undefined) {
    throw new Error(`No ${name} group.`);
  }
  return found;
}

describe("figureMarkup", () => {
  it("draws the faces, then the titles, and the marks of the marking", () => {
    const drawn = shapes(makeDesign(), "dimensions");
    expect(classes(drawn)).toEqual([
      "tail-board",
      "pin-board",
      "pin-area",
      "view-titles",
      "dimensions",
    ]);
    const tails = group(drawn, "tail-board");
    expect(tails.attributes["fill"]).toBe(fittedOf(makeDesign()).view.tailColor);
    expect(classes(tails.content).every((name) => name === "path")).toBe(true);
    const marks = classes(group(drawn, "dimensions").content);
    expect(new Set(marks)).toEqual(new Set(["mark-line", "mark-arrow", "mark-text"]));
  });

  it("leaves out the marks for none, and draws the running distances in their own group", () => {
    expect(classes(shapes(makeDesign(), "none"))).toEqual([
      "tail-board",
      "pin-board",
      "pin-area",
      "view-titles",
    ]);
    expect(classes(shapes(makeDesign(), "distances")).at(-1)).toBe("distances");
  });

  it("labels a lapped pin board's stipple, and dashes its hidden edges", () => {
    const drawn = shapes(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }), "none");
    expect(classes(drawn)).toEqual([
      "tail-board",
      "pin-board",
      "pin-area",
      "hidden-lines",
      "view-titles",
    ]);
    expect(classes(group(drawn, "pin-area").content).slice(-2)).toEqual(["stipple", "lap-labels"]);
    expect(classes(group(drawn, "hidden-lines").content)).toEqual([
      "hidden-backing",
      "hidden-dashes",
    ]);
  });

  it("hatches the sloped faces of a joint drawn with its ends", () => {
    const drawn = shapes(makeDesign({ joint: { type: "mitered_half_blind" } }), "none");
    const sloped = classes(group(drawn, "sloped").content);
    expect(sloped.at(-1)).toBe("hatching");
    expect(sloped.slice(0, -1).every((name) => name === "sloped-face")).toBe(true);
  });

  it("writes each label as text turned about its position", () => {
    const [label] = group(shapes(makeDesign(), "dimensions"), "dimensions").content.filter(
      (item): item is Markup => typeof item !== "string" && item.tag === "text",
    );
    expect(label?.attributes["transform"]).toMatch(/^translate\(.+ .+\) rotate\(.+\)$/);
    expect(label?.attributes["dy"]).toBe("0.35em");
    expect(typeof label?.content[0]).toBe("string");
  });

  it("leaves out the pin board's area and the titles when the figure has none", () => {
    const fitted = fittedOf(makeDesign());
    const figure = layoutFigure(fitted, "none");
    expect(classes(figureMarkup({ ...figure, dotted: [], titles: [] }))).toEqual([
      "tail-board",
      "pin-board",
    ]);
  });
});
