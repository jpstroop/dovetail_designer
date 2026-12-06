import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { StartDialog } from "../../../src/ui/start/StartDialog";

function dialog(): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
}

describe("StartDialog", () => {
  it("opens with New design focused and explains itself", () => {
    render(<StartDialog onNew={vi.fn()} onOpen={vi.fn()} onMessage={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Start a design" })).toBe(dialog());
    expect(dialog().open).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "New design" }));
    expect(dialog().getAttribute("aria-describedby")).toBe("start-hint");
  });

  it("closes and starts a new design", () => {
    const onNew = vi.fn();
    render(<StartDialog onNew={onNew} onOpen={vi.fn()} onMessage={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "New design" }));
    expect(dialog().open).toBe(false);
    expect(onNew).toHaveBeenCalledOnce();
  });

  it("closes and opens a design file, or says it couldn't read it", async () => {
    const onOpen = vi.fn();
    const onMessage = vi.fn();
    render(<StartDialog onNew={vi.fn()} onOpen={onOpen} onMessage={onMessage} />);
    const input = screen.getByLabelText("Open file…");
    fireEvent.change(input, { target: { files: [new File(["{}"], "box.json")] } });
    expect(dialog().open).toBe(false);
    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledWith("{}", "box.json");
    });
    const broken = new File(["x"], "bad.json");
    Object.defineProperty(broken, "text", { value: () => Promise.reject(new Error("gone")) });
    fireEvent.change(input, { target: { files: [broken] } });
    await waitFor(() => {
      expect(onMessage).toHaveBeenCalledWith({ text: "Could not read bad.json.", error: true });
    });
  });

  it("closes without a choice from Close or a press outside the panel", () => {
    const onNew = vi.fn();
    render(<StartDialog onNew={onNew} onOpen={vi.fn()} onMessage={vi.fn()} />);
    fireEvent.click(screen.getByText(/^Start a new design/));
    expect(dialog().open).toBe(true);
    fireEvent.click(dialog());
    expect(dialog().open).toBe(false);
    dialog().showModal();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog().open).toBe(false);
    expect(onNew).not.toHaveBeenCalled();
  });
});
