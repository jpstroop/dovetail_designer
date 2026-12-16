import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import { printPage } from "../../../src/core/print/printPage";
import { PrintTemplate } from "../../../src/ui/export/PrintTemplate";
import { fittedOf } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { markupNodes } from "../../support/markupNodes";
import { sameElements } from "../../support/markupNodes";

function figureOf(width: number): LayoutFigure {
  return layoutFigure(fittedOf(makeDesign({ width })), "dimensions");
}

function sizesShown(): ReadonlyArray<string> {
  const { style } = screen.getByRole("region", { name: "Printable layout" });
  return ["head", "width", "height"].map((name) => style.getPropertyValue(`--print-${name}`));
}

describe("PrintTemplate", () => {
  it("heads the page with the joint's description and the scale", () => {
    render(<PrintTemplate figure={figureOf(4)} lines={["Through dovetail", "Pins"]} />);
    screen.getByRole("heading", { name: "Dovetail layout" });
    screen.getByText("Through dovetail. Pins.");
    screen.getByText("Full size.");
  });

  it("prints a big layout whole on one page, saying its scale", () => {
    render(<PrintTemplate figure={figureOf(14)} lines={["Big"]} />);
    expect(screen.getAllByRole("img")).toHaveLength(1);
    screen.getByText(/^Scale: \d\d%\. Use the measurements, don’t trace\.$/);
  });

  it("prints the ruler when the layout shows it", () => {
    const fitted = fittedOf(makeDesign({ width: 4 }));
    const { container } = render(
      <PrintTemplate figure={layoutFigure(fitted, "ruler")} lines={[]} />,
    );
    const texts = [...container.querySelectorAll(".print-drawing .ruler text")].map(
      (text) => text.textContent,
    );
    expect(texts).toContain(fitted.ruler.steps[0]?.text);
  });

  it("sizes the page from the print settings, turned sideways for a landscape one", () => {
    const { container, rerender } = render(<PrintTemplate figure={figureOf(4)} lines={[]} />);
    expect(container.querySelector(".print-sheet.portrait")).not.toBeNull();
    expect(sizesShown()).toEqual(["0.95in", "7.5in", "9.95in"]);
    const mitered = fittedOf(makeDesign({ width: 12, joint: halfTailJoint() }));
    rerender(<PrintTemplate figure={layoutFigure(mitered, "ruler")} lines={[]} />);
    expect(container.querySelector(".print-sheet.landscape")).not.toBeNull();
    expect(sizesShown()).toEqual(["0.95in", "9.95in", "7.5in"]);
  });

  it("draws exactly the core's page, so a print made elsewhere matches", () => {
    const figure = figureOf(14);
    render(<PrintTemplate figure={figure} lines={["Big"]} />);
    const { drawing } = printPage(figure, ["Big"]);
    const drawn = screen.getAllByRole("img", { name: "Printed layout" });
    expect(sameElements(drawn, markupNodes([drawing]))).toBe(true);
  });
});
