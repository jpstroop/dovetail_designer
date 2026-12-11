import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { ZoomButtons } from "../../../src/ui/drawing/ZoomButtons";
import { FIT } from "../../../src/ui/drawing/zoom";
import { UI } from "../../../src/ui/uiConfig";

function buttons(): ReadonlyArray<HTMLButtonElement> {
  return ["Zoom in", "Zoom out", "Fit"].map((name) =>
    screen.getByRole<HTMLButtonElement>("button", { name }),
  );
}

describe("ZoomButtons", () => {
  it("steps the zoom in, out and back to fit", () => {
    const onStep = vi.fn();
    render(<ZoomButtons zoom={{ scale: 2, u: 0.5, v: 0.5 }} onStep={onStep} />);
    for (const button of buttons()) {
      fireEvent.click(button);
    }
    expect(onStep.mock.calls).toEqual([["in"], ["out"], ["fit"]]);
    expect(buttons().map((button) => button.title)).toEqual([
      "Zoom in",
      "Zoom out",
      "Fit the whole layout",
    ]);
  });

  it("only zooms in at the fit, and only out at the closest zoom", () => {
    const { rerender } = render(<ZoomButtons zoom={FIT} onStep={vi.fn()} />);
    expect(buttons().map((button) => button.disabled)).toEqual([false, true, true]);
    rerender(<ZoomButtons zoom={{ scale: UI.zoom.max, u: 0.5, v: 0.5 }} onStep={vi.fn()} />);
    expect(buttons().map((button) => button.disabled)).toEqual([true, false, false]);
  });
});
