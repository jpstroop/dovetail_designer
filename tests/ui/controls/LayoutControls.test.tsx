import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { nextSeed } from "../../../src/ui/controls/LayoutControls";
import { inches } from "../../makeDesign";
import { Harness } from "./harness";

afterEach(() => {
  vi.restoreAllMocks();
});

function setUp() {
  const onDesign = vi.fn<(design: Design) => void>();
  render(<Harness start={newDesign(inches(6), "in")} onDesign={onDesign} />);
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

function type(name: string, value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

describe("nextSeed", () => {
  it("never gives the current seed", () => {
    expect(nextSeed(1, 0)).toBe(2);
    expect(nextSeed(1, 0.99999)).toBe(0);
    expect(nextSeed(999, 0)).toBe(0);
  });
});

describe("LayoutControls", () => {
  it("sets an even layout's fields", () => {
    const last = setUp();
    type("Tails", "3");
    type("Pin width", "1/2");
    type("End pin width", "1/4");
    expect(last()?.layout).toEqual({
      type: "even",
      tails: 3,
      pinWidth: inches(1 / 2),
      endPinWidth: inches(1 / 4),
    });
    fireEvent.click(screen.getByRole("radio", { name: "Full" }));
    expect(last()?.layout).toMatchObject({ endPins: "full" });
    fireEvent.click(screen.getByRole("radio", { name: "Half" }));
    expect(last()?.layout).toMatchObject({ endPins: undefined });
    for (const name of ["tails", "pin width", "end pin width"]) {
      fireEvent.click(screen.getByRole("button", { name: `Use the suggested ${name}` }));
    }
    expect(last()?.layout).toEqual({
      type: "even",
      tails: undefined,
      pinWidth: undefined,
      endPins: undefined,
      endPinWidth: undefined,
    });
  });

  it("suggests the narrowest London pin that fits, following the boards and the slope", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "London" }));
    const shown = (name: string): string =>
      screen.getByRole<HTMLInputElement>("textbox", { name }).value;
    const pin = (): string => shown("Pin width");
    expect(pin()).toBe("1⁄4″");
    expect(shown("End pin width")).toBe("1⁄4″");
    expect(screen.queryByRole("alert")).toBeNull();
    type("Pin board thickness", "1/2");
    expect(pin()).toBe("3⁄16″");
    type("Slope", "1:4");
    expect(pin()).toBe("9⁄32″");
    type("Pin width", "1/2");
    fireEvent.blur(screen.getByRole("textbox", { name: "Pin width" }));
    type("Slope", "1:7");
    expect(pin()).toBe("1⁄2″");
    expect(last()?.layout).toEqual({ type: "london", pinWidth: inches(1 / 2) });
  });

  it("sets a graduated layout's ratio", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Graduated" }));
    type("Ratio", "1.5");
    expect(last()?.layout).toEqual({ type: "graduated", ratio: 1.5 });
  });

  it("sets a random layout's fields and draws a new seed", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Random" }));
    expect(screen.queryByRole("textbox", { name: "Pin width" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "New seed" }));
    expect(last()?.layout).toEqual({ type: "random", seed: 2 });
    type("Seed", "5");
    type("Narrowest pin", "1/4");
    type("Widest pin", "1/8");
    type("Variation", "0.2");
    expect(last()?.layout).toEqual({
      type: "random",
      seed: 5,
      pinWidthMin: inches(1 / 4),
      pinWidthMax: inches(1 / 8),
      variation: 0.2,
    });
    expect(screen.getByRole("alert").textContent).toBe(
      "Pin_width_max must not be less than pin_width_min",
    );
    fireEvent.click(screen.getByRole("button", { name: "New seed" }));
    expect(last()?.layout).toMatchObject({ seed: 6 });
  });

  it("switches to a custom layout", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Custom" }));
    expect(last()?.layout.type).toBe("custom");
    expect(screen.getByRole("textbox", { name: "Pin 1, bottom edge" })).toBeTruthy();
  });

  it("shows the end pin settings only while an edge ends in a pin", () => {
    const halves = (top: boolean): Design => ({
      ...newDesign(inches(6), "in"),
      joint: {
        type: "mitered",
        bottom: inches(3 / 4),
        top: top ? inches(3 / 4) : undefined,
        miterStyle: "half_tail",
      },
    });
    const { unmount } = render(<Harness start={halves(true)} onDesign={vi.fn()} />);
    expect(screen.queryByRole("radiogroup", { name: "End pins" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "End pin width" })).toBeNull();
    unmount();
    render(<Harness start={halves(false)} onDesign={vi.fn()} />);
    expect(screen.getByRole("radiogroup", { name: "End pins" })).toBeTruthy();
  });
});
