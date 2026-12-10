import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { createRef } from "react";
import { act } from "@testing-library/react";
import { vi } from "vitest";
import { DesignName } from "../../../src/ui/designs/DesignName";
import type { DesignNameHandle } from "../../../src/ui/designs/DesignName";

function field(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Design name" });
}

describe("DesignName", () => {
  it("shows the sample, not saved, with nothing to rename", () => {
    render(<DesignName name={undefined} saving="saved" onRename={vi.fn()} />);
    expect(screen.getByText("Sample")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Not saved");
  });

  it("shows whether the latest change is saved", () => {
    const { rerender } = render(<DesignName name="Box" saving="saving" onRename={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toBe("Saving…");
    rerender(<DesignName name="Box" saving="saved" onRename={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toBe("Saved");
    rerender(<DesignName name="Box" saving="failed" onRename={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toBe("Not saved");
  });

  it("renames in place: Enter or leaving the field saves", () => {
    const onRename = vi.fn();
    render(<DesignName name="Box" saving="saved" onRename={onRename} />);
    const button = screen.getByRole("button", { name: "Rename Box" });
    expect(button.textContent).toBe("Box");
    expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    fireEvent.click(button);
    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 3]);
    fireEvent.change(field(), { target: { value: " Chest " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onRename).toHaveBeenCalledWith("Chest");
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Rename Box" }));
    fireEvent.change(field(), { target: { value: "Lid" } });
    fireEvent.keyDown(field(), { key: "a" });
    fireEvent.blur(field());
    expect(onRename).toHaveBeenLastCalledWith("Lid");
  });

  it("cancels with Escape, and refuses an empty or unchanged name", () => {
    const onRename = vi.fn();
    render(<DesignName name="Box" saving="saved" onRename={onRename} />);
    fireEvent.click(screen.getByRole("button", { name: "Rename Box" }));
    fireEvent.change(field(), { target: { value: "Chest" } });
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Rename Box" }));
    fireEvent.change(field(), { target: { value: "  " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(field()).toBeTruthy();
    fireEvent.blur(field());
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Rename Box" }));
    fireEvent.blur(field());
    expect(onRename).not.toHaveBeenCalled();
  });

  it("opens the field through its handle, with the name selected", () => {
    const onRename = vi.fn();
    const handle = createRef<DesignNameHandle>();
    render(<DesignName ref={handle} name="Box (2)" saving="saved" onRename={onRename} />);
    act(() => {
      handle.current?.rename("Box (2)");
    });
    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 7]);
    fireEvent.change(field(), { target: { value: "Lid" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onRename).toHaveBeenCalledWith("Lid");
  });
});
