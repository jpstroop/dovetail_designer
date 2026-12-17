import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Fitted } from "../../../src/core/evaluate";
import { printPage } from "../../../src/core/print/printPage";
import { PrintTemplate } from "../../../src/ui/export/PrintTemplate";
import { fittedOf } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { markupNodes } from "../../support/markupNodes";
import { sameElements } from "../../support/markupNodes";

function boardOf(width: number): Fitted {
  return fittedOf(makeDesign({ width }));
}

function sizesShown(): ReadonlyArray<string> {
  const { style } = screen.getByRole("region", { name: "Printable layout" });
  return ["head", "width", "height"].map((name) => style.getPropertyValue(`--print-${name}`));
}

describe("PrintTemplate", () => {
  it("heads the page with the joint's description and the scale", () => {
    const fitted = boardOf(4);
    render(<PrintTemplate fitted={fitted} marking="dimensions" />);
    screen.getByRole("heading", { name: "Dovetail layout" });
    screen.getByText(`${fitted.summary.lines.join(". ")}.`);
    screen.getByText("Scale: 1:1.");
  });

  it("prints a big layout whole on one page, saying its scale", () => {
    render(<PrintTemplate fitted={boardOf(14)} marking="dimensions" />);
    expect(screen.getAllByRole("img")).toHaveLength(1);
    screen.getByText(/^Scale: 1:\d+(\.\d{1,2})?\. Use the measurements, don’t trace\.$/);
  });

  it("doesn’t mention measurements on a shrunk layout without any", () => {
    render(<PrintTemplate fitted={boardOf(12)} marking="none" />);
    screen.getByText(/^Scale: 1:\d+(\.\d{1,2})?\. Don’t trace\.$/);
  });

  it("prints the ruler when the layout shows it", () => {
    const fitted = boardOf(4);
    const { container } = render(<PrintTemplate fitted={fitted} marking="ruler" />);
    const texts = [...container.querySelectorAll(".print-drawing .ruler text")].map(
      (text) => text.textContent,
    );
    expect(texts).toContain(fitted.ruler.steps[0]?.text);
  });

  it("sizes the page from the print settings, turned sideways for a landscape one", () => {
    const { container, rerender } = render(
      <PrintTemplate fitted={boardOf(4)} marking="dimensions" />,
    );
    expect(container.querySelector(".print-sheet.portrait")).not.toBeNull();
    expect(sizesShown()).toEqual(["0.95in", "7.5in", "9.95in"]);
    const mitered = fittedOf(makeDesign({ width: 12, joint: halfTailJoint() }));
    rerender(<PrintTemplate fitted={mitered} marking="ruler" />);
    expect(container.querySelector(".print-sheet.landscape")).not.toBeNull();
    expect(sizesShown()).toEqual(["0.95in", "9.95in", "7.5in"]);
  });

  it("draws exactly the core's page, so a print made elsewhere matches", () => {
    const fitted = boardOf(14);
    render(<PrintTemplate fitted={fitted} marking="dimensions" />);
    const { drawing } = printPage(fitted, "dimensions");
    const drawn = screen.getAllByRole("img", { name: "Printed layout" });
    expect(sameElements(drawn, markupNodes([drawing]))).toBe(true);
  });
});
