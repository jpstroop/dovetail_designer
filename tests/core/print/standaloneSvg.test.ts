import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { figureMarkup } from "../../../src/core/drawing/figureMarkup";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import { markup } from "../../../src/core/drawing/markup";
import { markupText } from "../../../src/core/drawing/markup";
import { layoutSvg } from "../../../src/core/print/standaloneSvg";
import { PRINT_STYLE } from "../../../src/core/print/standaloneSvg";
import { standaloneSvg } from "../../../src/core/print/standaloneSvg";
import { fittedOf } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

const fitted = fittedOf(makeDesign());
const figure = layoutFigure(fitted, "dimensions");

function appStyles(): string {
  return ["drawing.css", "print.css"]
    .map((name) => readFileSync(join(import.meta.dirname, "../../../src/ui", name), "utf8"))
    .join("\n");
}

describe("PRINT_STYLE", () => {
  it("colors only the parts the app's stylesheets color", () => {
    const styles = appStyles();
    const names = new Set(PRINT_STYLE.match(/\.[a-z-]+/g));
    expect(names.size).toBeGreaterThan(10);
    for (const name of names) {
      expect(styles).toMatch(new RegExp(`\\${name}[\\s,{]`));
    }
  });

  it("uses the print colors and font", () => {
    const { ink, label, guide, light } = CONFIG.print.colors;
    for (const color of [ink, label, guide, light, CONFIG.print.font]) {
      expect(PRINT_STYLE).toContain(color);
    }
  });
});

describe("standaloneSvg", () => {
  it("writes an SVG file with its namespace and the print styles first", () => {
    const text = standaloneSvg(markup("svg", { width: "1in" }, [markup("rect", {})]));
    expect(text).toBe(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1in"><style>${PRINT_STYLE}</style>` +
        "<rect/></svg>",
    );
  });
});

describe("layoutSvg", () => {
  it("draws the whole figure at full size in millimeters", () => {
    const { box } = figure;
    const text = layoutSvg(figure);
    expect(text).toMatch(
      new RegExp(
        `^<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}mm" ` +
          `height="${box.height}mm" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" ` +
          'role="img" aria-label="Layout of the tail board’s outside face"><style>',
      ),
    );
    expect(text).toContain(figureMarkup(figure).map(markupText).join(""));
    expect(text.endsWith("</svg>")).toBe(true);
  });
});
