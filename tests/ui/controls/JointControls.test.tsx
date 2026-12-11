import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { inches } from "../../support/makeDesign";
import { JointFields } from "../../../src/ui/controls/JointControls";
import { FieldsHost } from "../../support/harness";
import { Harness } from "../../support/harness";

const SECRET_LAP = CONFIG.boardThickness * CONFIG.secretLapRatio;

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
    expect(last()?.joint).toEqual({ type: "half_blind", lap: inches(1) });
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

  it("makes a mitered half-blind joint with butt ends, then sets each end on its own", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered half-blind" }));
    expect(last()?.joint).toEqual({ type: "mitered_half_blind" });
    const top = screen.getByRole("radiogroup", { name: "Top end" });
    const bottom = screen.getByRole("radiogroup", { name: "Bottom end" });
    expect(within(top).getByRole("radio", { name: "Butt" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.queryByRole("radiogroup", { name: "Miter style" })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Top miter" })).toBeNull();
    expect(screen.getByRole("radiogroup", { name: "End pins" })).toBeTruthy();
    fireEvent.click(within(top).getByRole("radio", { name: "Half-pin miter" }));
    const topMiter = screen.getByRole<HTMLInputElement>("textbox", { name: "Top miter" });
    expect(topMiter.value).toBe("3⁄4″");
    fireEvent.click(within(bottom).getByRole("radio", { name: "Half-tail miter" }));
    expect(last()?.joint).toMatchObject({
      type: "mitered_half_blind",
      top: inches(3 / 4),
      bottomStyle: "half_tail",
    });
    expect(screen.getByRole("textbox", { name: "Bottom miter" })).toBeTruthy();
    fireEvent.change(topMiter, { target: { value: "1/2" } });
    fireEvent.click(within(top).getByRole("radio", { name: "Half-tail miter" }));
    expect(last()?.joint).toMatchObject({ top: inches(1 / 2), topStyle: "half_tail" });
    expect(screen.queryByRole("radiogroup", { name: "End pins" })).toBeNull();
    fireEvent.click(within(top).getByRole("radio", { name: "Butt" }));
    fireEvent.click(within(bottom).getByRole("radio", { name: "Butt" }));
    expect(screen.queryByRole("textbox", { name: "Top miter" })).toBeNull();
    expect(last()?.joint).toEqual({
      type: "mitered_half_blind",
      top: undefined,
      bottom: undefined,
      topStyle: undefined,
      bottomStyle: undefined,
    });
  });

  it("makes a secret mitered joint with one lap and no proud or end pins", () => {
    const last = setUp({ ...newDesign(inches(6), "in"), proud: inches(1 / 16) });
    expect(screen.getByRole("textbox", { name: "Proud" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "End pins" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Secret mitered" }));
    expect(last()?.joint).toEqual({
      type: "secret_mitered",
      lap: SECRET_LAP,
    });
    expect(last()?.proud).toBeUndefined();
    expect(screen.queryByRole("textbox", { name: "Proud" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Chamfer" })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "End pins" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "End pin width at baseline" })).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Lap" }), { target: { value: "3/16" } });
    expect(last()?.joint).toEqual({ type: "secret_mitered", lap: inches(3 / 16) });
  });

  it("sets a secret mitered joint's edge to first pin, half a tail until set", () => {
    const last = setUp({ ...newDesign(inches(6), "in"), layout: { type: "graduated", tails: 3 } });
    expect(screen.getByRole("radiogroup", { name: "Layout type" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Secret mitered" }));
    expect(last()?.layout).toEqual({ type: "even", tails: 3 });
    expect(screen.queryByRole("radiogroup", { name: "Layout type" })).toBeNull();
    expect(screen.getByRole("textbox", { name: "Tails" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Pin width at baseline" })).toBeTruthy();
    const edge = (): HTMLInputElement => screen.getByRole("textbox", { name: "Edge to first pin" });
    expect(edge().value).toBe("9⁄16″");
    fireEvent.change(edge(), { target: { value: "3/4" } });
    expect(last()?.joint).toEqual({
      type: "secret_mitered",
      lap: SECRET_LAP,
      edge: inches(3 / 4),
    });
    fireEvent.change(edge(), { target: { value: "3" } });
    expect(screen.getByText("Miters leave no width for the dovetails")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested edge to first pin" }));
    expect(last()?.joint).toEqual({
      type: "secret_mitered",
      lap: SECRET_LAP,
      edge: undefined,
    });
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
    fireEvent.click(screen.getByRole("radio", { name: "Mitered half-blind" }));
    expect(last()?.layout).toMatchObject({ tailWeights: [2] });
    const top = screen.getByRole("radiogroup", { name: "Top end" });
    fireEvent.click(within(top).getByRole("radio", { name: "Half-tail miter" }));
    expect(last()?.layout).toMatchObject({ tailWeights: [2, 1] });
    fireEvent.click(screen.getByRole("radio", { name: "Half-blind" }));
    expect(last()?.layout).toMatchObject({ tailWeights: [2] });
  });
});

describe("JointFields with a choice of corners", () => {
  it("gives a mitered half-blind joint its two end choices, not corners", () => {
    const start: Design = { ...newDesign(inches(6), "in"), joint: { type: "mitered_half_blind" } };
    render(
      <FieldsHost
        start={start}
        onDesign={vi.fn()}
        fields={(props) => <JointFields {...props} corners />}
      />,
    );
    expect(screen.queryByRole("radiogroup", { name: "Mitered corners" })).toBeNull();
    expect(screen.getByRole("radiogroup", { name: "Top end" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Bottom end" })).toBeTruthy();
  });

  it("miters the bottom, the top or both, keeping widths set where they still apply", () => {
    const onDesign = vi.fn<(design: Design) => void>();
    const start: Design = { ...newDesign(inches(6), "in"), joint: { type: "mitered", bottom: 10 } };
    render(
      <FieldsHost
        start={start}
        onDesign={onDesign}
        fields={(props) => <JointFields {...props} corners />}
      />,
    );
    const last = (): Design | undefined => onDesign.mock.lastCall?.[0];
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByRole("radio", { name: "Bottom" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "Both" }));
    expect(last()?.joint).toMatchObject({ type: "mitered", bottom: 10 });
    expect(screen.getByRole("textbox", { name: "Top miter" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Top" }));
    expect(last()?.joint).toMatchObject({ bottom: undefined });
    expect(screen.queryByRole("textbox", { name: "Bottom miter" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Bottom" }));
    expect(last()?.joint).toMatchObject({ top: undefined });
    expect(screen.getByRole("radio", { name: "Bottom" }).getAttribute("aria-checked")).toBe("true");
  });
});
