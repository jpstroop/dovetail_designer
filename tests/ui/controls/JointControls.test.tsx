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

  it("makes a secret mitered joint with one lap and no proud or end pins", () => {
    const last = setUp({ ...newDesign(inches(6), "in"), proud: inches(1 / 16) });
    screen.getByRole("textbox", { name: "Proud" });
    screen.getByRole("radiogroup", { name: "End pins" });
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
    screen.getByRole("radiogroup", { name: "Layout type" });
    fireEvent.click(screen.getByRole("radio", { name: "Secret mitered" }));
    expect(last()?.layout).toEqual({ type: "even", tails: 3 });
    expect(screen.queryByRole("radiogroup", { name: "Layout type" })).toBeNull();
    screen.getByRole("textbox", { name: "Tails" });
    screen.getByRole("textbox", { name: "Pin width at baseline" });
    const edge = (): HTMLInputElement => screen.getByRole("textbox", { name: "Edge to first pin" });
    expect(edge().value).toBe("9⁄16″");
    fireEvent.change(edge(), { target: { value: "3/4" } });
    expect(last()?.joint).toEqual({
      type: "secret_mitered",
      lap: SECRET_LAP,
      edge: inches(3 / 4),
    });
    fireEvent.change(edge(), { target: { value: "3" } });
    screen.getByText("Miters leave no width for the dovetails");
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
