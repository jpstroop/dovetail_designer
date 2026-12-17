import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { figureMarkup } from "../../../src/core/drawing/figureMarkup";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import { MARKINGS } from "../../../src/core/drawing/marks";
import { scaleNote } from "../../../src/core/print/pageFit";
import { printFigure } from "../../../src/core/print/printFigure";
import { inchLength } from "../../../src/core/print/printPage";
import { printPage } from "../../../src/core/print/printPage";
import { fittedOf } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

describe("inchLength", () => {
  it("writes millimeters as inches, rounded short", () => {
    expect(inchLength(CONFIG.inch * 0.85)).toBe("0.85in");
    expect(inchLength(10)).toBe("0.3937in");
  });
});

describe("printPage", () => {
  it("prints a small layout at full size, upright", () => {
    const fitted = fittedOf(makeDesign({ width: 4 }));
    const figure = layoutFigure(fitted, "dimensions");
    const page = printPage(fitted, "dimensions");
    expect(page).toMatchObject({
      orientation: "portrait",
      title: "Dovetail layout",
      scale: 1,
      scaleNote: "Scale: 1:1.",
    });
    expect(page.drawing.attributes).toEqual({
      class: "print-drawing",
      width: inchLength(figure.box.width),
      height: inchLength(figure.box.height),
      viewBox: `${figure.box.x} ${figure.box.y} ${figure.box.width} ${figure.box.height}`,
      role: "img",
      "aria-label": "Printed layout",
    });
    expect(page.drawing.content).toEqual(figureMarkup(figure));
  });

  it("describes the joint in sentences", () => {
    const fitted = fittedOf(makeDesign({ width: 4 }));
    const summary = { ...fitted.summary, lines: ["Through dovetail", "Pins"] };
    expect(printPage({ ...fitted, summary }, "none").about).toBe("Through dovetail. Pins.");
    expect(printPage({ ...fitted, summary: { ...summary, lines: [] } }, "none").about).toBe(".");
  });

  it("shrinks a layout too big for the page, text enlarged and all, and says its scale", () => {
    const pinThickness = 2;
    const fitted = fittedOf(makeDesign({ joint: secretJoint(0.5), width: 8, pinThickness }));
    const { figure, orientation, scale } = printFigure(fitted, "ruler");
    const page = printPage(fitted, "ruler");
    expect(figure.fontSize).toBeGreaterThan(fitted.dimensions.fontSize);
    expect(scale).toBeLessThan(1);
    expect(page).toMatchObject({ orientation, scale, scaleNote: scaleNote(scale) });
    expect(page.drawing.attributes).toMatchObject({
      width: inchLength(figure.box.width * scale),
      height: inchLength(figure.box.height * scale),
      viewBox: `${figure.box.x} ${figure.box.y} ${figure.box.width} ${figure.box.height}`,
    });
    expect(page.drawing.content).toEqual(figureMarkup(figure));
  });

  it("gives only the scale on a shrunk page, whatever the marking", () => {
    const fitted = fittedOf(makeDesign({ width: 14 }));
    for (const marking of MARKINGS) {
      const page = printPage(fitted, marking);
      expect(page.scale, marking).toBeLessThan(1);
      expect(page.scaleNote, marking).toBe(scaleNote(page.scale));
      expect(page.scaleNote, marking).toMatch(/^Scale: 1:\d+(\.\d{1,2})?\.$/);
    }
  });
});
