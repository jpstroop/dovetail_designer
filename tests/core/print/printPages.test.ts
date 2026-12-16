import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { figureMarkup } from "../../../src/core/drawing/figureMarkup";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { Markup } from "../../../src/core/drawing/markup";
import { inchLength } from "../../../src/core/print/printPages";
import { printPages } from "../../../src/core/print/printPages";
import { fittedOf } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

function figureOf(width: number): LayoutFigure {
  const fitted = fittedOf(makeDesign({ width }));
  return layoutFigure(fitted, "dimensions");
}

function alignmentOf(drawing: Markup): Markup | undefined {
  return drawing.content.find(
    (item): item is Markup => typeof item !== "string" && item.attributes["class"] === "alignment",
  );
}

describe("inchLength", () => {
  it("writes millimeters as inches, rounded short", () => {
    expect(inchLength(CONFIG.inch * 0.85)).toBe("0.85in");
    expect(inchLength(10)).toBe("0.3937in");
  });
});

describe("printPages", () => {
  it("prints a small layout full size on one page, with no marks to line pages up", () => {
    const figure = figureOf(4);
    const printed = printPages(figure, ["Through dovetail", "Pins"], "in");
    expect(printed.pages).toHaveLength(1);
    const [page] = printed.pages;
    expect(page?.title).toBe("Dovetail layout");
    expect(page?.about).toBe("Through dovetail. Pins.");
    expect(page?.placement).toBe("Full size.");
    expect(page?.drawing.attributes).toEqual({
      class: "print-tile",
      width: inchLength(figure.box.width),
      height: inchLength(figure.box.height),
      viewBox: `${figure.box.x} ${figure.box.y} ${figure.box.width} ${figure.box.height}`,
      role: "img",
      "aria-label": "Full-size layout",
    });
    expect(page?.drawing.content).toEqual(figureMarkup(figure));
    expect(printed.calibration.attributes["aria-label"]).toBe("Calibration bar, 2 inches");
    expect(printed.calibrationNote).toMatch(/^This bar should measure exactly 2″\./);
  });

  it("tiles a big layout across pages, each saying where it goes, with marks to line them up", () => {
    const figure = figureOf(14);
    const { pages, calibration } = printPages(figure, ["Big"], "mm");
    expect(pages.length).toBeGreaterThan(1);
    const [first, second] = pages;
    expect(first?.placement).toMatch(
      /^Full size, page 1 of \d+: row 1, column 1 of \d+ by \d+\. Lay each page over the next/,
    );
    expect(second?.drawing.attributes["aria-label"]).toBe("Full-size layout, page 2");
    for (const page of pages) {
      const marks = alignmentOf(page.drawing);
      expect(marks?.attributes["stroke-width"]).toBe(figure.lineWidth);
      expect(marks?.content.length).toBeGreaterThan(0);
    }
    expect(calibration.attributes["aria-label"]).toBe("Calibration bar, 50 millimeters");
  });

  it("ends a heading with one stop even with no lines", () => {
    expect(printPages(figureOf(4), [], "in").pages[0]?.about).toBe(".");
  });
});
