import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import { screen } from "@testing-library/react";
import type { JSX } from "react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { useZoomGestures } from "../../../src/ui/drawing/useZoomGestures";
import { FIT } from "../../../src/ui/drawing/zoom";
import { UI } from "../../../src/ui/uiConfig";

function Drawing(): JSX.Element {
  const { zoom, dragging, step, attach, handlers } = useZoomGestures(1);
  return (
    <>
      <svg ref={attach} role="img" aria-label="Drawing" {...handlers} />
      <output aria-label="Zoom">{`${zoom.scale} ${zoom.u} ${zoom.v} ${dragging}`}</output>
      <button
        type="button"
        onClick={() => {
          step("in");
        }}
      >
        In
      </button>
    </>
  );
}

function drawing(): HTMLElement {
  render(<Drawing />);
  const svg = screen.getByRole("img", { name: "Drawing" });
  Object.defineProperty(svg, "getBoundingClientRect", {
    value: () => ({ left: 0, top: 0, width: 100, height: 100 }),
  });
  return svg;
}

function shown(): string {
  return screen.getByRole("status", { name: "Zoom" }).textContent;
}

describe("useZoomGestures", () => {
  it("starts at the fit and steps the zoom", () => {
    const { result } = renderHook(() => useZoomGestures(1));
    expect(result.current.zoom).toBe(FIT);
    act(() => {
      result.current.step("in");
    });
    expect(result.current.zoom.scale).toBe(UI.zoom.step);
    act(() => {
      result.current.step("fit");
    });
    expect(result.current.zoom).toEqual(FIT);
  });

  it("zooms with the keys, a double-click and Ctrl-scroll", () => {
    const svg = drawing();
    fireEvent.keyDown(svg, { key: "+" });
    expect(shown()).toBe(`${UI.zoom.step} 0.5 0.5 false`);
    fireEvent.keyDown(svg, { key: "-" });
    expect(shown()).toBe("1 0.5 0.5 false");
    fireEvent.doubleClick(svg, { clientX: 50, clientY: 50 });
    expect(shown()).toBe(`${UI.zoom.step} 0.5 0.5 false`);
    expect(fireEvent.wheel(svg, { deltaY: 1000, ctrlKey: true, clientX: 50, clientY: 50 })).toBe(
      false,
    );
    expect(shown()).toBe("1 0.5 0.5 false");
  });

  it("drags only when zoomed in, until the pointer is let go or lost", () => {
    const svg = drawing();
    fireEvent.pointerDown(svg);
    expect(shown()).toMatch(/false$/);
    fireEvent.click(screen.getByRole("button", { name: "In" }));
    fireEvent.pointerDown(svg);
    expect(shown()).toMatch(/true$/);
    fireEvent.pointerUp(svg);
    expect(shown()).toMatch(/false$/);
    fireEvent.pointerDown(svg);
    fireEvent.pointerCancel(svg);
    expect(shown()).toMatch(/false$/);
  });
});
