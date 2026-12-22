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
import { inches } from "../../support/makeDesign";
import { Harness } from "../../support/harness";

afterEach(() => {
  vi.restoreAllMocks();
});

const PIN = "Pin width at baseline";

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
    expect(shown(PIN)).toBe('3/8"');
    type("Pin board thickness", "1/2");
    expect(shown(PIN)).toBe('1/4"');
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
    expect(screen.queryByRole("textbox", { name: "Narrowest pin at baseline" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "New seed" }));
    expect(last()?.layout).toEqual({ type: "random", seed: 2 });
    type(PIN, "3/8");
    expect(last()?.layout).toEqual({ type: "random", seed: 2, pinWidth: inches(3 / 8) });
    const same = screen.getByRole("checkbox", { name: "All pins the same width" });
    expect(same).toHaveProperty("checked", true);
    fireEvent.click(same);
    expect(last()?.layout).toEqual({
      type: "random",
      seed: 2,
      samePins: false,
      pinWidth: undefined,
    });
    expect(screen.queryByRole("textbox", { name: PIN })).toBeNull();
    type("Seed", "5");
    type("Narrowest pin at baseline", "1/4");
    type("Widest pin at baseline", "1/8");
    type("Variation", "0.2");
    expect(last()?.layout).toEqual({
      type: "random",
      samePins: false,
      pinWidth: undefined,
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
    fireEvent.click(screen.getByRole("checkbox", { name: "All pins the same width" }));
    expect(last()?.layout).toMatchObject({
      samePins: undefined,
      pinWidthMin: undefined,
      pinWidthMax: undefined,
    });
    screen.getByRole("textbox", { name: PIN });
  });

  it("shows each spaced layout's fields in order, each with its reset", () => {
    const last = setUp();
    const labels = (): ReadonlyArray<string> =>
      screen
        .getAllByRole("slider")
        .map((slider) => slider.getAttribute("aria-labelledby") ?? "")
        .map((id) => document.getElementById(id)?.textContent ?? "");
    expect(labels()).toEqual(expect.arrayContaining(["Tails", PIN]));
    expect(labels().indexOf("Tails")).toBe(labels().indexOf(PIN) - 1);
    fireEvent.click(screen.getByRole("radio", { name: "Random" }));
    const random = ["Tails", "Seed", PIN, "Variation"];
    expect(labels().filter((label) => random.includes(label))).toEqual(random);
    type("Variation", "0.2");
    expect(last()?.layout).toEqual({ type: "random", variation: 0.2 });
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested variation" }));
    expect(last()?.layout).toEqual({ type: "random", variation: undefined });
  });

  it("switches to a custom layout", () => {
    const last = setUp();
    const types = screen.getByRole("radiogroup", { name: "Layout type" });
    fireEvent.click(within(types).getByRole("radio", { name: "Custom" }));
    expect(last()?.layout.type).toBe("custom");
    screen.getByRole("textbox", { name: "Pin 1, bottom edge" });
  });
});
