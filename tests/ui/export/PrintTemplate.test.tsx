import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import { printPages } from "../../../src/core/print/printPages";
import { PrintTemplate } from "../../../src/ui/export/PrintTemplate";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";
import { markupNodes } from "../../support/markupNodes";
import { sameElements } from "../../support/markupNodes";

function figureOf(width: number): LayoutFigure {
  const fitted = fittedOf(makeDesign({ width }));
  return layoutFigure(fitted, "dimensions");
}

describe("PrintTemplate", () => {
  it("prints a small layout full size on one page", () => {
    const figure = figureOf(4);
    render(<PrintTemplate figure={figure} lines={["Through dovetail", "Pins"]} units="in" />);
    screen.getByRole("region", { name: "Printable layout" });
    const tile = screen.getByRole("img", { name: "Full-size layout" });
    expect(tile.getAttribute("width")).toBe(
      `${Math.round((figure.box.width / CONFIG.inch) * 1e4) / 1e4}in`,
    );
    screen.getByText("Through dovetail. Pins.");
    screen.getByText("Full size.");
    screen.getByRole("img", { name: "Calibration bar, 2 inches" });
    expect(tile.querySelector(".alignment")).toBeNull();
  });

  it("prints the ruler when the layout shows it", () => {
    const fitted = fittedOf(makeDesign({ width: 4 }));
    const { container } = render(
      <PrintTemplate figure={layoutFigure(fitted, "ruler")} lines={[]} units="in" />,
    );
    const texts = [...container.querySelectorAll(".print-tile .ruler text")].map(
      (text) => text.textContent,
    );
    expect(texts).toContain(fitted.ruler.steps[0]?.text);
  });

  it("sets its heading's height from the print settings", () => {
    const { container } = render(<PrintTemplate figure={figureOf(4)} lines={[]} units="in" />);
    expect(
      container
        .querySelector<HTMLElement>(".print-template")
        ?.style.getPropertyValue("--print-head"),
    ).toBe("0.85in");
  });

  it("tiles a big layout across pages with alignment marks", () => {
    render(<PrintTemplate figure={figureOf(14)} lines={["Big"]} units="mm" />);
    const pages = screen.getAllByRole("img", { name: /^Full-size layout, page \d+$/ });
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[0]?.querySelector(".alignment .cross")).not.toBeNull();
    expect(screen.getAllByText(/^Full size, page 1 of/)).toHaveLength(1);
    expect(screen.getAllByRole("img", { name: "Calibration bar, 50 millimeters" })).toHaveLength(
      pages.length,
    );
  });

  it("draws exactly the core's pages and calibration bars, so a print made elsewhere matches", () => {
    const figure = figureOf(14);
    render(<PrintTemplate figure={figure} lines={["Big"]} units="in" />);
    const { pages, calibration, calibrationNote } = printPages(figure, ["Big"], "in");
    const tiles = screen.getAllByRole("img", { name: /^Full-size layout, page \d+$/ });
    expect(sameElements(tiles, markupNodes(pages.map(({ drawing }) => drawing)))).toBe(true);
    const bars = screen.getAllByRole("img", { name: "Calibration bar, 2 inches" });
    expect(sameElements(bars, markupNodes(pages.map(() => calibration)))).toBe(true);
    expect(screen.getAllByText(calibrationNote)).toHaveLength(pages.length);
  });
});
