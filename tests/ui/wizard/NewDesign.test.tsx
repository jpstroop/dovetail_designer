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
import { NewDesign } from "../../../src/ui/wizard/NewDesign";
import type { NewDesignHandle } from "../../../src/ui/wizard/NewDesign";
import { inches } from "../../support/makeDesign";

function dialog(): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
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
  it("opens the wizard from the start, and cancels", () => {
    const handle = createRef<NewDesignHandle>();
    render(<NewDesign ref={handle} design={newDesign(inches(6), "in")} onFinish={vi.fn()} />);
    expect(dialog().open).toBe(false);
    act(() => {
      handle.current?.open();
    });
    expect(dialog().open).toBe(true);
    expect(screen.getByText("Step 1 of 4: Joint")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(dialog().open).toBe(false);
  });

  it("opens the wizard from outside", () => {
    const handle = createRef<NewDesignHandle>();
    render(<NewDesign ref={handle} design={newDesign(inches(6), "in")} onFinish={vi.fn()} />);
    act(() => {
      handle.current?.open();
    });
    expect(dialog().open).toBe(true);
    expect(screen.getByText("Step 1 of 4: Joint")).toBeTruthy();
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
    expect(screen.getByText("Step 4 of 4: Name")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Another" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create design" }));
    expect(onFinish).toHaveBeenLastCalledWith(newDesign(inches(6), "in"), "Another");
  });
});
