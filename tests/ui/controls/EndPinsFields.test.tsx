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
import { inches } from "../../support/makeDesign";
import { Harness } from "../../support/harness";

afterEach(() => {
  vi.restoreAllMocks();
});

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

describe("EndPinsFields", () => {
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

  it.each([
    ["half-blind", { type: "half_blind", lap: inches(1 / 4) }],
    ["mitered half-blind", { type: "mitered_half_blind" }],
  ] as const)("starts a %s joint at Full end pins, keeping Half and Custom", (_, joint) => {
    const onDesign = vi.fn<(design: Design) => void>();
    render(<Harness start={{ ...newDesign(inches(6), "in"), joint }} onDesign={onDesign} />);
    const last = (): Design | undefined => onDesign.mock.lastCall?.[0];
    const checked = (name: string): string | null =>
      within(screen.getByRole("radiogroup", { name: "End pins" }))
        .getByRole("radio", { name })
        .getAttribute("aria-checked");
    expect(checked("Full")).toBe("true");
    endPins("Half");
    expect(last()?.layout).toEqual({ type: "even", endPins: "half", endPinWidth: undefined });
    expect(checked("Half")).toBe("true");
    endPins("Custom");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: END_PIN }).value).toBe("3⁄16″");
    endPins("Full");
    expect(last()?.layout).toEqual({ type: "even", endPins: undefined, endPinWidth: undefined });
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
    screen.getByRole("radiogroup", { name: "End pins" });
  });
});
