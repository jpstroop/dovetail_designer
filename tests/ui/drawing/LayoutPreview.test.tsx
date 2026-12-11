import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { viewBoxOf } from "../../../src/ui/drawing/FigureShapes";
import { layoutFigure } from "../../../src/ui/drawing/layoutFigure";
import { LayoutPreview } from "../../../src/ui/drawing/LayoutPreview";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

describe("LayoutPreview", () => {
  it("draws the whole figure with no controls", () => {
    const fitted = fittedOf(makeDesign());
    const figure = layoutFigure(fitted.view, fitted.dimensions, "dimensions");
    render(<LayoutPreview figure={figure} />);
    const svg = screen.getByRole("img", { name: "Layout of the tail board’s outside face" });
    expect(svg.getAttribute("viewBox")).toBe(viewBoxOf(figure.box));
    expect(svg.querySelector(".dimensions")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
