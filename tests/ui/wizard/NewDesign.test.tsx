import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { createRef } from "react";
import { newDesign } from "../../../src/core/design/design";
import { NewDesign } from "../../../src/ui/wizard/NewDesign";
import type { NewDesignHandle } from "../../../src/ui/wizard/NewDesign";
import { inches } from "../../makeDesign";

function dialog(): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
}

describe("NewDesign", () => {
  it("opens the wizard from the start, and cancels", () => {
    render(<NewDesign design={newDesign(inches(6), "in")} onFinish={vi.fn()} />);
    expect(dialog().open).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "New design" }));
    expect(dialog().open).toBe(true);
    expect(screen.getByText("Step 1")).toBeTruthy();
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
    expect(screen.getByText("Step 1")).toBeTruthy();
  });

  it("finishes with the design and closes", () => {
    const onFinish = vi.fn();
    const start = { ...newDesign(inches(6), "in"), slope: 5 };
    render(<NewDesign design={start} onFinish={onFinish} />);
    fireEvent.click(screen.getByRole("button", { name: "New design" }));
    for (let step = 0; step < 13; step += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Use this layout" }));
    expect(onFinish).toHaveBeenCalledWith(newDesign(inches(6), "in"));
    expect(dialog().open).toBe(false);
    expect(screen.queryByText(/^Step/)).toBeNull();
  });
});
