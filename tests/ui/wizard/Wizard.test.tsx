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
import { screenQuestions } from "../../../src/core/wizard/wizardScreens";
import type { WizardScreen } from "../../../src/core/wizard/wizardState";
import { startWizard } from "../../../src/core/wizard/wizardState";
import { wizardReducer } from "../../../src/core/wizard/wizardState";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { labelsOf } from "../../support/offered";
import { offered } from "../../support/offered";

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
    click("Back");
    expect(title()).toBe("Step 1 of 4: Joint");
    click("Next");
    click("Next");
    expect(title()).toBe("Step 3 of 4: Layout");
    screen.getByRole("img");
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

  it("keeps the units chosen on the first step through the rest, and on the way back", () => {
    const onFinish = vi.fn();
    render(<Host onFinish={onFinish} />);
    fireEvent.click(screen.getByRole("radio", { name: "Millimeters" }));
    click("Next");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("152.4 mm");
    click("Back");
    expect(screen.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    click("Next");
    click("Next");
    click("Next");
    screen.getByText(/^152\.4 mm wide/);
    click("Create design");
    expect(onFinish).toHaveBeenCalledWith(newDesign(inches(6), "mm"), expect.any(String));
  });

  it("waits for a layout that works before going on", () => {
    render(<Host onFinish={vi.fn()} />);
    click("Next");
    click("Next");
    fireEvent.change(screen.getByRole("textbox", { name: "Tails" }), { target: { value: "30" } });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Next" }).disabled).toBe(true);
    screen.getByText(/^This design doesn’t work yet/);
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

const START = newDesign(inches(6), "in");

const DESIGNS: ReadonlyArray<Design> = [
  START,
  { ...START, units: "mm", proud: inches(1 / 16), chamfer: inches(1 / 32) },
  { ...START, joint: { type: "half_blind", lap: inches(1 / 4) } },
  { ...START, joint: secretJoint() },
  { ...START, joint: halfTailJoint(), layout: { type: "custom", pinWidths: [10, 10, 10] } },
  { ...START, joint: { type: "mitered", bottom: inches(3 / 4) } },
  {
    ...START,
    joint: { type: "mitered_half_blind", top: inches(1 / 2), topStyle: "half_tail" },
    layout: { type: "random", endPins: "custom", endPinWidth: inches(1 / 4) },
  },
  { ...START, layout: { type: "graduated" } },
  { ...START, layout: { type: "random", samePins: false } },
];

function labelOf(element: Element): string {
  if (element instanceof HTMLFieldSetElement) {
    return element.querySelector("legend")?.textContent ?? "";
  }
  if (element instanceof HTMLButtonElement) {
    return `[${element.textContent}]`;
  }
  if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) {
    return element.labels?.[0]?.textContent ?? "";
  }
  return element.getAttribute("aria-label") ?? "";
}

function asked(): ReadonlyArray<string> {
  const step = document.querySelector(".wizard-step");
  const fields = step?.querySelectorAll(
    "fieldset, [role='radiogroup'], input.dtaw-input, input[type='checkbox'], select, " +
      "button.dtaw-button",
  );
  return [...(fields ?? [])].map(labelOf);
}

describe("Wizard and the core's screens", () => {
  it("asks each screen's questions as the core defines them, in the same order", () => {
    const screens: ReadonlyArray<WizardScreen> = ["joint", "size", "layout"];
    for (const design of DESIGNS) {
      for (const shown of screens) {
        const { unmount } = render(
          <Wizard
            state={{ screen: shown, design, name: undefined }}
            dispatch={vi.fn()}
            onFinish={vi.fn()}
          />,
        );
        expect(asked()).toEqual(labelsOf(screenQuestions(shown, design, offered(design))));
        unmount();
      }
    }
  });
});
