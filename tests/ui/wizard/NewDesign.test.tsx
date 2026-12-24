import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { createRef } from "react";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { WIZARD_NOTE } from "../../../src/core/wizard/wizardScreens";
import { NewDesign } from "../../../src/ui/wizard/NewDesign";
import type { NewDesignHandle } from "../../../src/ui/wizard/NewDesign";
import { inches } from "../../support/makeDesign";
import { pressEscape } from "../../support/pressEscape";

function dialog(): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
}

function opened(): () => void {
  const handle = createRef<NewDesignHandle>();
  render(<NewDesign ref={handle} design={newDesign(inches(6), "in")} onFinish={vi.fn()} />);
  expect(dialog().open).toBe(false);
  const open = (): void => {
    act(() => {
      handle.current?.open();
    });
  };
  open();
  expect(dialog().open).toBe(true);
  return open;
}

function finish(onFinish: (design: Design, name: string) => Promise<boolean>): void {
  const start = { ...newDesign(inches(6), "in"), slope: 5 };
  const handle = createRef<NewDesignHandle>();
  render(<NewDesign ref={handle} design={start} onFinish={onFinish} />);
  act(() => {
    handle.current?.open();
  });
  for (let step = 0; step < 3; step += 1) {
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
  }
  fireEvent.click(screen.getByRole("button", { name: "Create design" }));
}

describe("NewDesign", () => {
  it("is a wide dialog with a note that doesn't describe it", () => {
    opened();
    expect(screen.getByRole("dialog", { name: "New design" })).toBe(dialog());
    expect(dialog().className).toBe("dtaw-dialog dtaw-dialog-wide wizard-dialog");
    screen.getByText(WIZARD_NOTE);
    expect(dialog().hasAttribute("aria-describedby")).toBe(false);
  });

  it.each([
    [
      "Cancel",
      (): void => {
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      },
    ],
    [
      "Escape",
      (): void => {
        pressEscape(dialog());
      },
    ],
  ])("closes from %s, and opens again from the first step", (_, close) => {
    const open = opened();
    screen.getByText("Step 1 of 4: Joint");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    screen.getByText("Step 2 of 4: Size and boards");
    close();
    expect(dialog().open).toBe(false);
    open();
    expect(dialog().open).toBe(true);
    screen.getByText("Step 1 of 4: Joint");
  });

  it("stays open on a press outside its panel", () => {
    opened();
    fireEvent.click(dialog());
    expect(dialog().open).toBe(true);
  });

  it("finishes with the design and closes once it is created", async () => {
    const onFinish = vi.fn(() => Promise.resolve(true));
    finish(onFinish);
    expect(onFinish).toHaveBeenCalledWith(
      newDesign(inches(6), "in"),
      expect.stringMatching(/^Through, \d+ tails$/),
    );
    await waitFor(() => {
      expect(dialog().open).toBe(false);
    });
    expect(screen.queryByText(/^Step/)).toBeNull();
  });

  it("stays on its last screen with every choice when the design isn't created", async () => {
    const onFinish = vi.fn(() => Promise.resolve(false));
    finish(onFinish);
    await act(() => Promise.resolve());
    expect(onFinish).toHaveBeenCalledOnce();
    expect(dialog().open).toBe(true);
    screen.getByText("Step 4 of 4: Name");
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Another" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create design" }));
    expect(onFinish).toHaveBeenLastCalledWith(newDesign(inches(6), "in"), "Another");
  });
});
