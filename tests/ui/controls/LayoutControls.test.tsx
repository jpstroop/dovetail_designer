import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { evaluate } from "../../../src/core/evaluate";
import { nextSeed } from "../../../src/ui/controls/LayoutControls";
import { inches } from "../../makeDesign";
import { Harness } from "./harness";

afterEach(() => {
  vi.restoreAllMocks();
});

const PIN = "Pin width at baseline";
const END_PIN = "End pin width at baseline";

function setUp() {
  const onDesign = vi.fn<(design: Design) => void>();
  render(<Harness start={newDesign(inches(6), "in")} onDesign={onDesign} />);
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

function type(name: string, value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

function endPins(name: string): void {
  const group = screen.getByRole("radiogroup", { name: "End pins" });
  fireEvent.click(within(group).getByRole("radio", { name }));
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
    type(PIN, "1/2");
    expect(last()?.layout).toEqual({ type: "even", tails: 3, pinWidth: inches(1 / 2) });
    endPins("Full");
    expect(last()?.layout).toEqual({
      type: "even",
      tails: 3,
      pinWidth: inches(1 / 2),
      endPins: "full",
      endPinWidth: undefined,
    });
    endPins("Half");
    expect(last()?.layout).toMatchObject({ endPins: undefined });
    for (const name of ["tails", "pin width at baseline"]) {
      fireEvent.click(screen.getByRole("button", { name: `Use the suggested ${name}` }));
    }
    expect(last()?.layout).toEqual({ type: "even" });
  });

  it("shows the end pin width only for custom end pins, starting where the choice was", () => {
    const last = setUp();
    const shown = (): string =>
      screen.getByRole<HTMLInputElement>("textbox", { name: END_PIN }).value;
    expect(screen.queryByRole("textbox", { name: END_PIN })).toBeNull();
    endPins("Custom");
    expect(shown()).toBe("3⁄16″");
    expect(last()?.layout).toEqual({
      type: "even",
      endPins: "custom",
      endPinWidth: inches(3 / 16),
    });
    expect(screen.queryByRole("button", { name: /end pin width/ })).toBeNull();
    type(END_PIN, "1/4");
    expect(last()?.layout).toEqual({ type: "even", endPins: "custom", endPinWidth: inches(1 / 4) });
    endPins("Full");
    expect(last()?.layout).toEqual({ type: "even", endPins: "full", endPinWidth: undefined });
    expect(screen.queryByRole("textbox", { name: END_PIN })).toBeNull();
    endPins("Custom");
    expect(shown()).toBe("3⁄8″");
    type(END_PIN, "0");
    expect(screen.getByRole("textbox", { name: END_PIN }).getAttribute("aria-invalid")).toBe(
      "true",
    );
    endPins("Half");
    expect(last()?.layout).toEqual({ type: "even", endPins: undefined, endPinWidth: undefined });
  });

  it("suggests pins half the pin board's thickness, and takes any that leave 1⁄64″", () => {
    const last = setUp();
    const shown = (name: string): string =>
      screen.getByRole<HTMLInputElement>("textbox", { name }).value;
    const fit = (): string => {
      const design = last();
      if (design === undefined) {
        return "unchanged";
      }
      const result = evaluate(design);
      return result.kind === "failed" ? result.message : result.kind;
    };
    expect(shown(PIN)).toBe("3⁄8″");
    type("Pin board thickness", "1/2");
    expect(shown(PIN)).toBe("1⁄4″");
    type("Pin board thickness", "3/4");
    endPins("Full");
    type(PIN, "1/4");
    expect(fit()).toBe("fitted");
    type(PIN, "15/64");
    expect(fit()).toBe("fitted");
    type(PIN, "7/32");
    expect(fit()).toMatch(/to leave 1⁄64″ to saw and chop$/);
    expect(last()?.layout).toEqual({
      type: "even",
      endPins: "full",
      endPinWidth: undefined,
      pinWidth: inches(7 / 32),
    });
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
    expect(screen.queryByRole("textbox", { name: PIN })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "New seed" }));
    expect(last()?.layout).toEqual({ type: "random", seed: 2 });
    type("Seed", "5");
    type("Narrowest pin at baseline", "1/4");
    type("Widest pin at baseline", "1/8");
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
    const types = screen.getByRole("radiogroup", { name: "Layout type" });
    fireEvent.click(within(types).getByRole("radio", { name: "Custom" }));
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
    expect(screen.queryByRole("textbox", { name: END_PIN })).toBeNull();
    unmount();
    render(<Harness start={halves(false)} onDesign={vi.fn()} />);
    expect(screen.getByRole("radiogroup", { name: "End pins" })).toBeTruthy();
  });
});
