import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { inches } from "../../makeDesign";
import { Harness } from "./harness";

function setUp(start: Design = newDesign(inches(6), "in")) {
  const onDesign = vi.fn<(design: Design) => void>();
  render(<Harness start={start} onDesign={onDesign} />);
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

describe("JointControls", () => {
  it("sets a half-blind joint's lap", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Half-blind" }));
    expect(last()?.joint).toEqual({ type: "half_blind", lap: inches(3 / 16) });
    fireEvent.change(screen.getByRole("textbox", { name: "Lap" }), { target: { value: "1/4" } });
    expect(last()?.joint).toEqual({ type: "half_blind", lap: inches(1 / 4) });
    fireEvent.change(screen.getByRole("textbox", { name: "Lap" }), { target: { value: "1" } });
    expect(screen.getByRole("alert").textContent).toMatch(/must be thinner than the pin board/);
  });

  it("turns each miter on and off and sizes it", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered" }));
    expect(last()?.joint).toEqual({ type: "mitered", bottom: inches(3 / 4) });
    fireEvent.click(screen.getByRole("checkbox", { name: "Miter the top corner" }));
    expect(last()?.joint).toEqual({ type: "mitered", bottom: inches(3 / 4), top: inches(3 / 4) });
    fireEvent.change(screen.getByRole("textbox", { name: "Top miter" }), {
      target: { value: "1/2" },
    });
    expect(last()?.joint).toEqual({ type: "mitered", bottom: inches(3 / 4), top: inches(1 / 2) });
    fireEvent.click(screen.getByRole("checkbox", { name: "Miter the bottom corner" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Miter the top corner" }));
    expect(last()?.joint).toEqual({ type: "mitered", bottom: undefined, top: undefined });
    expect(screen.getByRole("alert").textContent).toBe(
      "A mitered joint needs a top miter, a bottom miter or both",
    );
  });

  it("puts a half pin or a half tail beside the miters", () => {
    const last = setUp();
    expect(screen.queryByRole("radiogroup", { name: "Miter style" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered" }));
    expect(screen.getByRole("radio", { name: "Half-pin" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "Half-tail" }));
    expect(last()?.joint).toEqual({
      type: "mitered",
      bottom: inches(3 / 4),
      miterStyle: "half_tail",
    });
    expect(screen.getByRole("radio", { name: "Half-tail" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "Half-pin" }));
    expect(last()?.joint).toEqual({
      type: "mitered",
      bottom: inches(3 / 4),
      miterStyle: undefined,
    });
  });

  it("makes a mitered half-blind joint with half tails, or half pins and miter bands", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered half-blind" }));
    expect(last()?.joint).toEqual({ type: "mitered_half_blind" });
    expect(screen.getByRole("radio", { name: "Half-tail" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.queryByRole("textbox", { name: "Top miter" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Miter the top corner" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Half-pin" }));
    expect(last()?.joint).toEqual({ type: "mitered_half_blind", miterStyle: "half_pin" });
    const top = screen.getByRole("textbox", { name: "Top miter" });
    expect(top).toHaveProperty("value", "3⁄4″");
    fireEvent.change(top, { target: { value: "1/2" } });
    expect(last()?.joint).toEqual({
      type: "mitered_half_blind",
      miterStyle: "half_pin",
      top: inches(1 / 2),
    });
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested top miter" }));
    expect(last()?.joint).toEqual({
      type: "mitered_half_blind",
      miterStyle: "half_pin",
      top: undefined,
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Bottom miter" }), {
      target: { value: "1/4" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Half-tail" }));
    expect(last()?.joint).toEqual({ type: "mitered_half_blind", miterStyle: undefined });
  });

  it("shows a mitered half-blind joint's band problem beside the band", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered half-blind" }));
    fireEvent.click(screen.getByRole("radio", { name: "Half-pin" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Bottom miter" }), {
      target: { value: "0" },
    });
    expect(last()?.joint).toMatchObject({ bottom: 0 });
    expect(screen.getByRole("alert").textContent).toBe("Must be greater than zero");
  });

  it("keeps a custom layout's weights in step with its half tails", () => {
    const start: Design = {
      ...newDesign(inches(6), "in"),
      joint: { type: "mitered", bottom: inches(3 / 4), miterStyle: "half_tail" },
      layout: { type: "custom", pinWidths: [inches(1 / 2), inches(1 / 4)], tailWeights: [1, 2] },
    };
    const last = setUp(start);
    fireEvent.click(screen.getByRole("checkbox", { name: "Miter the top corner" }));
    expect(last()?.layout).toMatchObject({ tailWeights: [1, 2, 1] });
    fireEvent.click(screen.getByRole("radio", { name: "Half-pin" }));
    expect(last()?.layout).toMatchObject({ tailWeights: [2] });
    fireEvent.click(screen.getByRole("radio", { name: "Through" }));
    expect(last()?.layout).toMatchObject({ tailWeights: [2] });
  });
});
