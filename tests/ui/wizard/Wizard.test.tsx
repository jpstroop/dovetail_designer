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
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { wizardReducer } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../support/makeDesign";

function Host({
  onFinish,
}: {
  readonly onFinish: (design: Design, name: string) => void;
}): JSX.Element {
  const [state, setState] = useState(() => startWizard(newDesign(inches(6), "in")));
  return (
    <Wizard
      state={state}
      dispatch={(action) => {
        setState(wizardReducer(state, action));
      }}
      onFinish={onFinish}
    />
  );
}

function click(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function title(): string {
  return screen.getByRole("heading", { level: 3 }).textContent;
}

describe("Wizard", () => {
  it("goes through four screens and creates the design under its name", () => {
    const onFinish = vi.fn();
    render(<Host onFinish={onFinish} />);
    expect(title()).toBe("Step 1 of 4: Joint");
    const steps = screen.getByRole("list", { name: "Steps" });
    expect(steps.textContent).toBe("JointSize and boardsLayoutName");
    expect(screen.getByText("Joint").getAttribute("aria-current")).toBe("step");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Back" }).disabled).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: /^Half-blind/ }));
    click("Next");
    expect(title()).toBe("Step 2 of 4: Size and boards");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 3 }));
    expect(screen.getByRole("textbox", { name: "Width" }).id).toBe("wizard-width");
    click("Back");
    expect(title()).toBe("Step 1 of 4: Joint");
    click("Next");
    click("Next");
    expect(title()).toBe("Step 3 of 4: Layout");
    expect(screen.getByRole("img")).toBeTruthy();
    click("Next");
    expect(title()).toBe("Step 4 of 4: Name");
    const name = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
    expect(name.value).toMatch(/^Half-blind, \d+ tails$/);
    expect(document.activeElement).toBe(name);
    fireEvent.change(name, { target: { value: "  " } });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Create design" }).disabled).toBe(
      true,
    );
    fireEvent.change(name, { target: { value: " Drawer " } });
    click("Create design");
    expect(onFinish).toHaveBeenCalledWith(
      { ...newDesign(inches(6), "in"), joint: { type: "half_blind", lap: inches(3 / 16) } },
      "Drawer",
    );
  });

  it("waits for a layout that works before going on", () => {
    render(<Host onFinish={vi.fn()} />);
    click("Next");
    click("Next");
    fireEvent.change(screen.getByRole("textbox", { name: "Tails" }), { target: { value: "30" } });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Next" }).disabled).toBe(true);
    expect(screen.getByText(/^This design doesn’t work yet/)).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Tails" }), { target: { value: "4" } });
    click("Next");
    expect(title()).toBe("Step 4 of 4: Name");
  });

  it("jumps back from the summary to the screen that sets a line, keeping the name typed", () => {
    render(<Host onFinish={vi.fn()} />);
    click("Next");
    click("Next");
    click("Next");
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Lid" } });
    click("Change size");
    expect(title()).toBe("Step 2 of 4: Size and boards");
    click("Next");
    click("Next");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Lid");
  });
});
