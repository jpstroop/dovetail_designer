import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { LayoutDrawing } from "../../../src/ui/drawing/LayoutDrawing";
import { layoutFigure } from "../../../src/ui/drawing/layoutFigure";
import { makeDesign } from "../../makeDesign";
import { secretJoint } from "../../makeDesign";
import { fittedOf } from "../fitted";

describe("LayoutDrawing", () => {
  it("shows the layout and chooses its marking", () => {
    const fitted = fittedOf(makeDesign());
    const figure = layoutFigure(fitted.view, fitted.dimensions, "dimensions");
    const onMarking = vi.fn();
    render(<LayoutDrawing figure={figure} onMarking={onMarking} />);
    expect(
      screen.getByRole("img", { name: "Layout of the tail board’s outside face" }),
    ).toBeTruthy();
    const choice = screen.getByRole("radiogroup", { name: "Show" });
    expect(choice).toBeTruthy();
    const checked = screen.getByRole("radio", { checked: true });
    expect(checked.textContent).toBe("Dimensions");
    fireEvent.click(screen.getByRole("radio", { name: "None" }));
    expect(onMarking).toHaveBeenLastCalledWith("none");
    fireEvent.click(screen.getByRole("radio", { name: "Distances from the top edge" }));
    expect(onMarking).toHaveBeenLastCalledWith("distances");
  });

  it("says a secret mitered joint's layout is inside the laps, marked after rebating", () => {
    const fitted = fittedOf(makeDesign({ joint: secretJoint() }));
    const figure = layoutFigure(fitted.view, fitted.dimensions, "none");
    render(<LayoutDrawing figure={figure} onMarking={vi.fn()} />);
    expect(screen.getByRole("img", { name: "Layout of the joint inside the laps" })).toBeTruthy();
    expect(
      screen.getByText(
        /^The joint is hidden on both faces\. This is what you mark out after rebating/,
      ),
    ).toBeTruthy();
  });

  it("scrolls the layout into view from its heading, without motion when asked", () => {
    const fitted = fittedOf(makeDesign());
    const figure = layoutFigure(fitted.view, fitted.dimensions, "none");
    const scroll = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      value: scroll,
      configurable: true,
    });
    let reduced = false;
    Object.defineProperty(window, "matchMedia", {
      value: (query: string) => ({ matches: reduced && query.includes("reduce") }),
      configurable: true,
    });
    render(<LayoutDrawing figure={figure} onMarking={vi.fn()} />);
    const heading = screen.getByRole("heading", { name: "Layout" });
    const button = screen.getByRole("button", { name: "Layout" });
    expect(heading.contains(button)).toBe(true);
    fireEvent.click(button);
    expect(scroll).toHaveBeenLastCalledWith({ behavior: "smooth", block: "start" });
    expect(scroll.mock.contexts.at(-1)).toBe(
      screen.getByRole("region", { name: "Layout drawing" }),
    );
    reduced = true;
    fireEvent.click(button);
    expect(scroll).toHaveBeenLastCalledWith({ behavior: "auto", block: "start" });
  });
});
