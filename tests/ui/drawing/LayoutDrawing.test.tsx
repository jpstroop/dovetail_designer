import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { PHONE_SCREEN } from "dtaw-common";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { UI } from "../../../src/ui/uiConfig";
import { LayoutDrawing } from "../../../src/ui/drawing/LayoutDrawing";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { LayoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { Marking } from "../../../src/core/drawing/marks";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { mediaQuery } from "../../support/mediaQuery";
import { secretJoint } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

function viewBox(): ReadonlyArray<number> {
  const drawing = screen.getByRole("img", { name: "Layout of the tail board’s outside face" });
  return (drawing.getAttribute("viewBox") ?? "").split(" ").map(Number);
}

function drawLayout(): { svg: Element; rerender: (marking: Marking) => void } {
  const fitted = fittedOf(makeDesign());
  const figure = (marking: Marking): LayoutFigure => layoutFigure(fitted, marking);
  const { rerender } = render(
    <LayoutDrawing figure={figure("dimensions")} printable onMarking={vi.fn()} />,
  );
  const svg = screen.getByRole("img", { name: "Layout of the tail board’s outside face" });
  const { width, height } = figure("dimensions").box;
  Object.defineProperty(svg, "getBoundingClientRect", {
    value: () => ({ left: 0, top: 0, width: (100 * width) / height, height: 100 }),
  });
  return {
    svg,
    rerender: (marking): void => {
      rerender(<LayoutDrawing figure={figure(marking)} printable onMarking={vi.fn()} />);
    },
  };
}

describe("LayoutDrawing", () => {
  it("shows the layout and chooses its marking", () => {
    const fitted = fittedOf(makeDesign());
    const figure = layoutFigure(fitted, "dimensions");
    const onMarking = vi.fn();
    render(<LayoutDrawing figure={figure} printable onMarking={onMarking} />);
    screen.getByRole("img", { name: "Layout of the tail board’s outside face" });
    screen.getByRole("radiogroup", { name: "Show" });
    expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
      "None",
      "Dimensions",
      "Distances from the top edge",
      "Diagonal ruler",
    ]);
    const checked = screen.getByRole("radio", { checked: true });
    expect(checked.textContent).toBe("Dimensions");
    fireEvent.click(screen.getByRole("radio", { name: "None" }));
    expect(onMarking).toHaveBeenLastCalledWith("none");
    fireEvent.click(screen.getByRole("radio", { name: "Distances from the top edge" }));
    expect(onMarking).toHaveBeenLastCalledWith("distances");
    fireEvent.click(screen.getByRole("radio", { name: "Diagonal ruler" }));
    expect(onMarking).toHaveBeenLastCalledWith("ruler");
  });

  it("says a secret mitered joint's layout is the tail board's inside face", () => {
    const fitted = fittedOf(makeDesign({ joint: secretJoint() }));
    const figure = layoutFigure(fitted, "none");
    render(<LayoutDrawing figure={figure} printable onMarking={vi.fn()} />);
    screen.getByRole("img", {
      name: "Layout of the tail board’s inside face, both ends and the rebated ends",
    });
    screen.getByText(
      /^The joint is hidden on both faces, so this is the tail board’s inside face.+drawn apart\. Dotted areas are the pin board, and hatched faces are mitered\.$/,
    );
  });

  it("says where a half-blind joint's ends are, and what the dots and dashes mean", () => {
    const fitted = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const figure = layoutFigure(fitted, "none");
    render(<LayoutDrawing figure={figure} printable onMarking={vi.fn()} />);
    screen.getByText(
      "The tail board’s outside face, and at the right, the top and bottom ends of the " +
        "corner. Dotted areas are the pin board, and dashed lines are hidden edges.",
    );
  });

  it("lists every key of a mitered joint's views", () => {
    const fitted = fittedOf(makeDesign({ joint: { type: "mitered", bottom: inches(0.5) } }));
    const figure = layoutFigure(fitted, "none");
    render(<LayoutDrawing figure={figure} printable onMarking={vi.fn()} />);
    screen.getByText(
      /Dotted areas are the pin board, hatched faces are mitered, and dashed lines are hidden edges\.$/,
    );
  });

  it("says where a mitered half-blind joint's views are, and what hatching means", () => {
    const fitted = fittedOf(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const figure = layoutFigure(fitted, "none");
    render(<LayoutDrawing figure={figure} printable onMarking={vi.fn()} />);
    screen.getByRole("img", {
      name: "Layout of the tail board’s outside face, the pin board’s end and both ends",
    });
    screen.getByText(
      /the pin board’s end to its right.+Dotted areas are the pin board, and hatched faces/,
    );
  });

  it("folds away its drawing and tools from its heading, keeping the heading", () => {
    const figure = layoutFigure(fittedOf(makeDesign()), "none");
    render(<LayoutDrawing figure={figure} printable onMarking={vi.fn()} />);
    const region = screen.getByRole("region", { name: "Layout drawing" });
    const heading = screen.getByRole("heading", { name: "Layout" });
    const toggle = screen.getByRole("button", { name: "Layout" });
    expect(region.contains(heading) && heading.contains(toggle)).toBe(true);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    for (const name of ["Zoom in", "Print"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
    expect(screen.queryByRole("radiogroup", { name: "Show" })).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    screen.getByRole("heading", { name: "Layout" });
    fireEvent.click(toggle);
    screen.getByRole("radiogroup", { name: "Show" });
    expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
      "None",
      "Dimensions",
      "Distances from the top edge",
      "Diagonal ruler",
    ]);
    screen.getByRole("button", { name: "Print" });
    screen.getByRole("img", { name: "Layout of the tail board’s outside face" });
  });

  it.each([
    ["Layout", "a wide screen", false],
    ["Layout drawing", "a phone", true],
  ])("is headed %s on %s, its region named Layout drawing", (title, _, phone) => {
    mediaQuery(PHONE_SCREEN, phone);
    drawLayout();
    const region = screen.getByRole("region", { name: "Layout drawing" });
    expect(within(region).getByRole("heading").textContent).toBe(title);
  });

  it("changes its heading as the window crosses a phone's width, keeping its zoom and fold", () => {
    const phone = mediaQuery(PHONE_SCREEN, false);
    const { svg } = drawLayout();
    const region = screen.getByRole("region", { name: "Layout drawing" });
    const toggle = screen.getByRole("button", { name: "Layout" });
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    const zoomed = viewBox();
    fireEvent.click(toggle);
    toggle.focus();
    for (const [narrow, title] of [
      [true, "Layout drawing"],
      [false, "Layout"],
    ] as const) {
      act(() => {
        phone.change(narrow);
      });
      expect(screen.getByRole("region", { name: "Layout drawing" })).toBe(region);
      expect(screen.getByRole("button", { name: title })).toBe(toggle);
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(toggle);
    }
    fireEvent.click(toggle);
    expect(screen.getByRole("img")).toBe(svg);
    expect(viewBox()).toEqual(zoomed);
  });

  it("zooms in and out with its buttons, and back to the fit", () => {
    drawLayout();
    const fit = viewBox();
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    const fitButton = screen.getByRole("button", { name: "Fit" });
    expect(screen.getByRole("group", { name: "Zoom" }).contains(zoomIn)).toBe(true);
    expect(
      [zoomIn, zoomOut, fitButton].map(({ textContent, title }) => [textContent, title]),
    ).toEqual([
      ["+", "Zoom in"],
      ["−", "Zoom out"],
      ["Fit", "Fit the whole layout"],
    ]);
    expect(zoomOut).toHaveProperty("disabled", true);
    expect(fitButton).toHaveProperty("disabled", true);
    fireEvent.click(zoomIn);
    const once = viewBox();
    expect(once[2]).toBeCloseTo((fit[2] ?? 0) / UI.zoom.step);
    expect(once[3]).toBeCloseTo((fit[3] ?? 0) / UI.zoom.step);
    expect(zoomOut).toHaveProperty("disabled", false);
    fireEvent.click(zoomIn);
    fireEvent.click(zoomOut);
    expect(viewBox()[2]).toBeCloseTo(once[2] ?? 0);
    for (let step = 0; step < 10; step += 1) {
      fireEvent.click(zoomIn);
    }
    expect(zoomIn).toHaveProperty("disabled", true);
    expect(viewBox()[2]).toBeCloseTo((fit[2] ?? 0) / UI.zoom.max);
    fireEvent.click(fitButton);
    expect(viewBox()).toEqual(fit);
    expect(fitButton).toHaveProperty("disabled", true);
  });

  it("zooms with the + and − keys when the drawing has focus", () => {
    const { svg } = drawLayout();
    const fit = viewBox();
    fireEvent.keyDown(svg, { key: "+" });
    expect(viewBox()[2]).toBeLessThan(fit[2] ?? 0);
    fireEvent.keyDown(svg, { key: "=" });
    fireEvent.keyDown(svg, { key: "-" });
    fireEvent.keyDown(svg, { key: "-" });
    expect(viewBox()).toEqual(fit);
    expect(fireEvent.keyDown(svg, { key: "a" })).toBe(true);
    expect(viewBox()).toEqual(fit);
  });

  it("pans by dragging only when zoomed in, showing that it can be dragged", () => {
    const { svg } = drawLayout();
    const fit = viewBox();
    fireEvent.pointerDown(svg, { clientX: 50, clientY: 50 });
    fireEvent.pointerMove(svg, { clientX: 10, clientY: 50 });
    expect(viewBox()).toEqual(fit);
    expect(svg.getAttribute("class")).toBe("layout-svg");
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(svg.getAttribute("class")).toBe("layout-svg zoomed");
    const zoomed = viewBox();
    fireEvent.pointerDown(svg, { clientX: 50, clientY: 50, button: 2 });
    fireEvent.pointerMove(svg, { clientX: 10, clientY: 50 });
    expect(viewBox()).toEqual(zoomed);
    fireEvent.pointerDown(svg, { clientX: 50, clientY: 50 });
    expect(svg.getAttribute("class")).toBe("layout-svg zoomed dragging");
    fireEvent.pointerMove(svg, { clientX: 40, clientY: 45 });
    fireEvent.pointerMove(svg, { clientX: 30, clientY: 40 });
    const panned = viewBox();
    expect(panned[0]).toBeGreaterThan(zoomed[0] ?? 0);
    expect(panned[1]).toBeGreaterThan(zoomed[1] ?? 0);
    expect(panned[2]).toBe(zoomed[2]);
    fireEvent.pointerUp(svg);
    expect(svg.getAttribute("class")).toBe("layout-svg zoomed");
    fireEvent.pointerMove(svg, { clientX: 0, clientY: 0 });
    expect(viewBox()).toEqual(panned);
    fireEvent.pointerDown(svg, { clientX: 50, clientY: 50 });
    fireEvent.pointerCancel(svg);
    fireEvent.pointerMove(svg, { clientX: 0, clientY: 0 });
    expect(viewBox()).toEqual(panned);
  });

  it("zooms toward the pointer with a pinch or Ctrl-scroll, and lets a plain scroll pass", () => {
    const { svg } = drawLayout();
    const fit = viewBox();
    expect(fireEvent.wheel(svg, { deltaY: -100 })).toBe(true);
    expect(viewBox()).toEqual(fit);
    expect(fireEvent.wheel(svg, { deltaY: -100, ctrlKey: true, clientX: 0, clientY: 0 })).toBe(
      false,
    );
    const pinched = viewBox();
    expect(pinched[2]).toBeLessThan(fit[2] ?? 0);
    expect(pinched[0]).toBeCloseTo(fit[0] ?? 0);
    expect(pinched[1]).toBeCloseTo(fit[1] ?? 0);
    fireEvent.wheel(svg, { deltaY: 10, deltaMode: 1, metaKey: true });
    expect(viewBox()[2]).toBeGreaterThan(pinched[2] ?? 0);
  });

  it("zooms in at the point double-clicked", () => {
    const { svg } = drawLayout();
    const fit = viewBox();
    fireEvent.doubleClick(svg, { clientX: 0, clientY: 0 });
    const zoomed = viewBox();
    expect(zoomed[2]).toBeCloseTo((fit[2] ?? 0) / UI.zoom.step);
    expect(zoomed[0]).toBeCloseTo(fit[0] ?? 0);
    expect(zoomed[1]).toBeCloseTo(fit[1] ?? 0);
  });

  it("keeps the zoom when the figure changes", () => {
    const { rerender } = drawLayout();
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    rerender("none");
    expect(screen.getByRole("button", { name: "Fit" })).toHaveProperty("disabled", false);
    const fitted = fittedOf(makeDesign());
    const { box } = layoutFigure(fitted, "none");
    expect(viewBox()[2]).toBeCloseTo(box.width / UI.zoom.step);
  });
});
