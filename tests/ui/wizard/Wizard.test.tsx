import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import type { JSX } from "react";
import { useState } from "react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { Wizard } from "../../../src/ui/wizard/Wizard";
import type { WizardState } from "../../../src/ui/wizard/wizardState";
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../makeDesign";
import { drive } from "./drive";

function Host({
  start,
  onFinish,
}: {
  readonly start: WizardState;
  readonly onFinish: (design: Design, name: string) => void;
}): JSX.Element {
  const [state, setState] = useState(start);
  return <Wizard state={state} onState={setState} onFinish={onFinish} />;
}

const START = startWizard(newDesign(inches(6), "in"));

function next(): void {
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
}

describe("Wizard", () => {
  it("asks each question in turn and finishes with the design", () => {
    const onFinish = vi.fn();
    render(<Host start={START} onFinish={onFinish} />);
    expect(screen.getByText("Step 1")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Back" }).disabled).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: /Millimeters/ }));
    next();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: /Joint width/ }).value).toBe(
      "152.4",
    );
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole<HTMLInputElement>("radio", { name: /Millimeters/ }).checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: /Inches/ }));
    next();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: /Joint width/ }).value).toBe("6");
    for (let step = 0; step < 6; step += 1) next();
    fireEvent.click(screen.getByRole("radio", { name: /Half-blind/ }));
    next();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: /Lap/ }).value).toBe("3/16");
    next();
    fireEvent.change(screen.getByRole("textbox", { name: /stand proud/ }), {
      target: { value: "1/32" },
    });
    expect(screen.getByText(/only the pins stand proud/)).toBeTruthy();
    for (let step = 0; step < 5; step += 1) next();
    expect(screen.getByRole("table", { name: "Pins and tails" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use this layout" }));
    expect(screen.getByRole("textbox", { name: /Chamfer/ })).toBeTruthy();
    next();
    const name = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
    expect(name.value).toMatch(/^Half-blind, \d+ tails$/);
    expect(document.activeElement).toBe(name);
    expect([name.selectionStart, name.selectionEnd]).toEqual([0, name.value.length]);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("textbox", { name: /Chamfer/ })).toBeTruthy();
    next();
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "  " } });
    const create = screen.getByRole<HTMLButtonElement>("button", { name: "Create design" });
    expect(create.disabled).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: " Drawer " },
    });
    fireEvent.click(create);
    expect(onFinish).toHaveBeenCalledWith(
      drive(START, { "joint-type": "half_blind", proud: "1/32" }).design,
      "Drawer",
    );
  });

  it("shows a problem and stays", () => {
    render(<Host start={START} onFinish={vi.fn()} />);
    next();
    fireEvent.change(screen.getByRole("textbox", { name: /Joint width/ }), {
      target: { value: "x" },
    });
    next();
    expect(screen.getByRole("alert").textContent).toMatch(/^Cannot read "x"/);
    expect(screen.getByText("Step 2")).toBeTruthy();
  });

  it("asks for a color of your own", () => {
    render(<Host start={START} onFinish={vi.fn()} />);
    for (let step = 0; step < 3; step += 1) next();
    fireEvent.click(screen.getByRole("radio", { name: /^Color/ }));
    next();
    expect(screen.getByLabelText<HTMLInputElement>("Tail board color").value).toBe("#ead7b0");
  });

  it("offers to change a layout that doesn't fit", () => {
    render(<Host start={START} onFinish={vi.fn()} />);
    for (let step = 0; step < 10; step += 1) next();
    fireEvent.change(screen.getByRole("textbox", { name: /Number of tails/ }), {
      target: { value: "30" },
    });
    for (let step = 0; step < 3; step += 1) next();
    expect(screen.getByRole("alert").textContent).toMatch(/^That layout doesn’t work: Pins add up/);
    expect(screen.queryByRole("button", { name: "Use this layout" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Change the layout" }));
    expect(screen.getByRole("group", { name: "Layout" })).toBeTruthy();
  });

  it("asks for a name once every step is done", () => {
    render(<Wizard state={finishedState()} onState={vi.fn()} onFinish={vi.fn()} />);
    expect(screen.getByRole("textbox", { name: "Name" })).toBeTruthy();
  });
});

function finishedState(): WizardState {
  return { ...START, index: 99 };
}
