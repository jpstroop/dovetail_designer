import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { NumberField } from "../../../src/ui/controls/NumberField";
import { lengthScale } from "../../../src/ui/controls/scales";
import { SLIDERS } from "../../../src/ui/controls/sliders";

const scale = lengthScale("in", SLIDERS.proud);

function text(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Proud" });
}

function slider(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("slider", { name: "Proud" });
}

describe("NumberField", () => {
  it("shows a set value in the text field and on the slider", () => {
    const onChange = vi.fn();
    render(
      <NumberField id="proud" label="Proud" scale={scale} value={1.5875} onChange={onChange} />,
    );
    expect(text().value).toBe("1⁄16″");
    expect(Number(slider().value)).toBeCloseTo(1 / 16);
    expect(screen.queryByText("Suggested")).toBeNull();
    fireEvent.change(slider(), { target: { value: "0.125" } });
    expect(onChange).toHaveBeenCalledWith(3.175);
  });

  it("applies typed text as it reads, says what it can't read, and tidies up on leaving", () => {
    const onChange = vi.fn();
    render(
      <NumberField id="proud" label="Proud" scale={scale} value={1.5875} onChange={onChange} />,
    );
    fireEvent.change(text(), { target: { value: "1/8" } });
    expect(onChange).toHaveBeenLastCalledWith(3.175);
    fireEvent.change(text(), { target: { value: "1/" } });
    expect(text().value).toBe("1/");
    expect(screen.getByRole("alert").textContent).toMatch(/^Cannot read "1\/" as a length/);
    expect(text().getAttribute("aria-invalid")).toBe("true");
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.blur(text());
    expect(text().value).toBe("1⁄16″");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the suggestion until set, and goes back to it", () => {
    const onReset = vi.fn();
    const { rerender } = render(
      <NumberField
        id="proud"
        label="Proud"
        scale={scale}
        value={undefined}
        optional={{ suggestion: 0, onReset }}
        onChange={vi.fn()}
      />,
    );
    expect(text().value).toBe("0″");
    expect(screen.getByText("Suggested")).toBeTruthy();
    rerender(
      <NumberField
        id="proud"
        label="Proud"
        scale={scale}
        value={1}
        optional={{ suggestion: 0, onReset }}
        onChange={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested proud" }));
    expect(onReset).toHaveBeenCalled();
  });

  it("shows nothing when there is no suggestion to offer, and a problem from outside", () => {
    render(
      <NumberField
        id="proud"
        label="Proud"
        scale={scale}
        value={undefined}
        optional={{ suggestion: undefined, onReset: vi.fn() }}
        onChange={vi.fn()}
        problem="Too big"
      />,
    );
    expect(text().value).toBe("");
    expect(Number(slider().value)).toBe(0);
    expect(screen.getByRole("alert").textContent).toBe("Too big");
  });
});
