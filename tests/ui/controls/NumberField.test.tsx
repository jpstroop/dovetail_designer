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
  it("labels its own fields when the same field shows twice on the page", () => {
    render(
      <>
        <NumberField label="Proud" scale={scale} value={1.5875} onChange={vi.fn()} />
        <NumberField label="Proud" scale={scale} value={3.175} onChange={vi.fn()} />
      </>,
    );
    const boxes = screen.getAllByRole<HTMLInputElement>("textbox", { name: "Proud" });
    expect(boxes.map((box) => box.value)).toEqual(["1⁄16″", "1⁄8″"]);
    expect(new Set(boxes.map((box) => box.id)).size).toBe(2);
    expect(screen.getAllByRole("slider", { name: "Proud" })).toHaveLength(2);
  });

  it("shows a set value in the text field and on the slider", () => {
    const onChange = vi.fn();
    render(<NumberField label="Proud" scale={scale} value={1.5875} onChange={onChange} />);
    expect(text().value).toBe("1⁄16″");
    expect(Number(slider().value)).toBeCloseTo(1 / 16);
    expect(screen.queryByText("Suggested")).toBeNull();
    fireEvent.change(slider(), { target: { value: "0.125" } });
    expect(onChange).toHaveBeenCalledWith(3.175);
  });

  it("applies typed text whenever it reads, with no error while typing", () => {
    const onChange = vi.fn();
    render(<NumberField label="Proud" scale={scale} value={1.5875} onChange={onChange} />);
    for (const typed of ["3", "3/"]) {
      fireEvent.change(text(), { target: { value: typed } });
      expect(text().value).toBe(typed);
      expect(screen.queryByRole("alert")).toBeNull();
      expect(text().getAttribute("aria-invalid")).toBe("false");
    }
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall?.[0]).toBeCloseTo(76.2);
    fireEvent.change(text(), { target: { value: "3/8" } });
    expect(onChange.mock.lastCall?.[0]).toBeCloseTo(9.525);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("tidies text that reads on leaving the field or pressing Enter", () => {
    render(<NumberField label="Proud" scale={scale} value={1.5875} onChange={vi.fn()} />);
    fireEvent.blur(text());
    expect(text().value).toBe("1⁄16″");
    fireEvent.change(text(), { target: { value: "1/16" } });
    fireEvent.keyDown(text(), { key: "Tab" });
    expect(text().value).toBe("1/16");
    fireEvent.keyDown(text(), { key: "Enter" });
    expect(text().value).toBe("1⁄16″");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    ["leaving the field", (): void => void fireEvent.blur(text())],
    ["pressing Enter", (): void => void fireEvent.keyDown(text(), { key: "Enter" })],
  ])("says what it can't read on %s, keeps the text, and clears once fixed", (_, done) => {
    const onChange = vi.fn();
    render(<NumberField label="Proud" scale={scale} value={1.5875} onChange={onChange} />);
    fireEvent.change(text(), { target: { value: "1/" } });
    done();
    expect(text().value).toBe("1/");
    expect(screen.getByRole("alert").textContent).toMatch(/^Cannot read "1\/" as a length/);
    expect(text().getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(text(), { target: { value: "1/x" } });
    expect(screen.getByRole("alert").textContent).toMatch(/^Cannot read "1\/x" as a length/);
    fireEvent.change(text(), { target: { value: "1/8" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onChange).toHaveBeenCalledExactlyOnceWith(3.175);
    fireEvent.change(text(), { target: { value: "1/" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the suggestion until set, and goes back to it", () => {
    const onReset = vi.fn();
    const { rerender } = render(
      <NumberField
        label="Proud"
        scale={scale}
        value={undefined}
        optional={{ suggestion: 0, onReset }}
        onChange={vi.fn()}
      />,
    );
    expect(text().value).toBe("0″");
    screen.getByText("Suggested");
    rerender(
      <NumberField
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
