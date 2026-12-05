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
  const last = (): Design | undefined => onDesign.mock.lastCall?.[0];
  return { last };
}

function type(name: string, value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

describe("ControlsPanel", () => {
  it("covers the size fields", () => {
    const { last } = setUp();
    expect(screen.getByRole("complementary", { name: "Controls" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Millimeters" }));
    expect(last()?.units).toBe("mm");
    type("Width", "200");
    expect(last()?.width).toBe(200);
    type("Slope", "1:6");
    expect(last()?.slope).toBe(6);
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested slope" }));
    expect(last()?.slope).toBeUndefined();
    expect(screen.queryByRole("textbox", { name: "Chamfer" })).toBeNull();
    type("Proud", "2");
    expect(last()?.proud).toBe(2);
    type("Chamfer", "0.5");
    expect(last()?.chamfer).toBe(0.5);
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested chamfer" }));
    expect(last()?.chamfer).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested proud" }));
    expect(last()?.proud).toBeUndefined();
  });

  it("covers both boards", () => {
    const { last } = setUp();
    type("Tail board thickness", "1/2");
    expect(last()?.tailBoard.thickness).toBeCloseTo(inches(1 / 2));
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested tail board thickness" }));
    expect(last()?.tailBoard.thickness).toBeUndefined();
    type("Pin board thickness", "5/8");
    expect(last()?.pinBoard.thickness).toBeCloseTo(inches(5 / 8));
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested pin board thickness" }));
    expect(last()?.pinBoard.thickness).toBeUndefined();
    fireEvent.change(screen.getByRole("combobox", { name: "Tail board wood" }), {
      target: { value: "oak" },
    });
    expect(last()?.tailBoard.species).toBe("oak");
    fireEvent.change(screen.getByRole("combobox", { name: "Pin board wood" }), {
      target: { value: "cherry" },
    });
    expect(last()?.pinBoard.species).toBe("cherry");
  });

  it("leaves out the proud and the chamfer for a mitered half-blind joint, clearing them", () => {
    const { last } = setUp({ ...newDesign(inches(6), "in"), proud: 2, chamfer: 1 });
    expect(screen.getByRole("textbox", { name: "Chamfer" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered half-blind" }));
    expect(last()).toMatchObject({ proud: undefined, chamfer: undefined });
    expect(screen.queryByRole("textbox", { name: "Proud" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Chamfer" })).toBeNull();
  });

  it("makes a board's suggested thickness follow the other's when the joint has a miter", () => {
    const { last } = setUp({
      ...newDesign(inches(6), "in"),
      joint: { type: "mitered_half_blind" },
    });
    type("Tail board thickness", "1/2");
    expect(last()?.pinBoard.thickness).toBeUndefined();
    expect(screen.getByRole("textbox", { name: "Pin board thickness" })).toHaveProperty(
      "value",
      "1⁄2″",
    );
    type("Pin board thickness", "5/8");
    expect(screen.getByText(/^A mitered joint needs both boards the same thickness/)).toBeTruthy();
  });

  it("shows a problem beside its field, and one without a field above the controls", () => {
    setUp();
    type("Width", "0");
    expect(screen.getByText("Must be greater than zero")).toBeTruthy();
    type("Width", "1/4");
    const general = screen.getAllByRole("alert")[0];
    expect(general?.className).toBe("problem general");
    expect(general?.textContent).toMatch(/^Pin/);
  });
});
