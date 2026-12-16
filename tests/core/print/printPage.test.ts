import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { figureMarkup } from "../../../src/core/drawing/figureMarkup";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { Marking } from "../../../src/core/drawing/marks";
import { MARKINGS } from "../../../src/core/drawing/marks";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { inchLength } from "../../../src/core/print/printPage";
import { printPage } from "../../../src/core/print/printPage";
import { fittedOf } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const { area: AREA } = CONFIG.print;

const POINTS_PER_INCH = 72;

const LEAST_POINTS = { ruler: 5.5, others: 8 };

const JOINTS: ReadonlyArray<Joint> = [
  { type: "through" },
  { type: "half_blind", lap: inches(0.25) },
  halfTailJoint(),
  { type: "mitered_half_blind" },
  secretJoint(),
];

const LAYOUTS: ReadonlyArray<Layout> = [
  { type: "even" },
  { type: "graduated", ratio: 1.1 },
  { type: "random" },
  { type: "custom", pinWidths: [0.25, 0.25, 0.25].map(inches) },
];

function figureOf(width: number, marking: Marking = "dimensions"): LayoutFigure {
  return layoutFigure(fittedOf(makeDesign({ width })), marking);
}

function boxed(width: number, height: number): LayoutFigure {
  return { ...figureOf(4), box: { x: 0, y: 0, width, height } };
}

function noteAt(scale: number): string {
  const { width, height } = AREA.portrait;
  return printPage(boxed(width / scale, height / scale), []).scaleNote;
}

describe("inchLength", () => {
  it("writes millimeters as inches, rounded short", () => {
    expect(inchLength(CONFIG.inch * 0.85)).toBe("0.85in");
    expect(inchLength(10)).toBe("0.3937in");
  });
});

describe("printPage", () => {
  it("prints a small layout at full size, upright", () => {
    const figure = figureOf(4);
    const page = printPage(figure, ["Through dovetail", "Pins"]);
    expect(page).toMatchObject({
      orientation: "portrait",
      title: "Dovetail layout",
      about: "Through dovetail. Pins.",
      scale: 1,
      scaleNote: "Full size.",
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

  it("ends a heading with one stop even with no lines", () => {
    expect(printPage(figureOf(4), []).about).toBe(".");
  });

  it("shrinks a layout too big for the page, keeping all of it, and says its scale", () => {
    const { width, height } = AREA.portrait;
    const page = printPage(boxed(width, height * 1.25), []);
    expect(page.orientation).toBe("portrait");
    expect(page.scale).toBeCloseTo(0.8, 9);
    expect(page.scaleNote).toBe("Scale: 80%. Use the measurements, don’t trace.");
    expect(page.drawing.attributes).toMatchObject({
      width: inchLength(width * 0.8),
      height: inchLength(height),
      viewBox: `0 0 ${width} ${height * 1.25}`,
    });
  });

  it("never rounds a shrunk drawing's scale up to full size", () => {
    expect(noteAt(0.9999)).toBe("Scale: 99%. Use the measurements, don’t trace.");
  });

  it("gives the scale to two figures, so that a tiny one never reads as 0%", () => {
    expect(noteAt(0.286)).toMatch(/^Scale: 29%\./);
    expect(noteAt(0.0637)).toMatch(/^Scale: 6\.4%\./);
    expect(noteAt(0.00237)).toMatch(/^Scale: 0\.24%\./);
  });

  it("stays at full size up to the page's own size, and shrinks just past it", () => {
    const { width, height } = AREA.portrait;
    expect(printPage(boxed(width, height), []).scale).toBe(1);
    expect(printPage(boxed(width, height + 0.01), []).scale).toBeLessThan(1);
  });

  it("turns to landscape only when the drawing prints larger that way", () => {
    const { width, height } = AREA.landscape;
    expect(printPage(boxed(width, height), [])).toMatchObject({
      orientation: "landscape",
      scale: 1,
    });
    expect(printPage(boxed(AREA.portrait.width, height), []).orientation).toBe("portrait");
    expect(printPage(boxed(width * 2, width * 2), []).orientation).toBe("portrait");
  });

  it("fits every joint, layout and marking from 3 to 36 inches, with text that can be read", () => {
    for (const joint of JOINTS) {
      for (const layout of joint.type === "secret_mitered" ? LAYOUTS.slice(0, 1) : LAYOUTS) {
        for (const width of [3, 6, 12, 24, 36]) {
          const fitted = fittedOf(makeDesign({ joint, layout, width }));
          for (const marking of MARKINGS) {
            const figure = layoutFigure(fitted, marking);
            const { orientation, scale } = printPage(figure, []);
            const area = AREA[orientation];
            const name = `${joint.type} ${layout.type} ${width} ${marking}`;
            expect(figure.box.width * scale, name).toBeLessThanOrEqual(area.width + 1e-9);
            expect(figure.box.height * scale, name).toBeLessThanOrEqual(area.height + 1e-9);
            const points = (figure.fontSize * scale * POINTS_PER_INCH) / CONFIG.inch;
            if (width >= 12) {
              expect(points, name).toBeGreaterThan(
                marking === "ruler" ? LEAST_POINTS.ruler : LEAST_POINTS.others,
              );
            }
          }
        }
      }
    }
  });
});
