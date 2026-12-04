import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { FileActions } from "../../../src/ui/export/FileActions";
import { OpenJson } from "../../../src/ui/export/FileActions";
import { makeDesign } from "../../makeDesign";

afterEach(() => {
  vi.restoreAllMocks();
});

const design = makeDesign();

function downloads(): Array<{ name: string; blob: Blob }> {
  const made: Array<Blob> = [];
  const saved: Array<{ name: string; blob: Blob }> = [];
  Object.defineProperty(URL, "createObjectURL", {
    value: (blob: Blob) => {
      made.push(blob);
      return "blob:test";
    },
    configurable: true,
  });
  Object.defineProperty(URL, "revokeObjectURL", { value: vi.fn(), configurable: true });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const blob = made.at(-1);
    if (blob !== undefined) saved.push({ name: this.download, blob });
  });
  return saved;
}

describe("FileActions", () => {
  it("saves the design, named after it", async () => {
    const saved = downloads();
    render(<FileActions design={design} json="{}" works dispatch={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Save JSON" }));
    expect(saved.map((item) => item.name)).toEqual(["through-even-6in.json"]);
    expect(await saved[0]?.blob.text()).toBe("{}");
    expect(screen.queryByRole("button", { name: /SVG/ })).toBeNull();
  });

  it("prints", () => {
    const print = vi.fn();
    Object.defineProperty(window, "print", { value: print, configurable: true });
    render(<FileActions design={design} json="{}" works dispatch={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(print).toHaveBeenCalled();
  });

  it("waits for a design that works before offering the layout", () => {
    render(<FileActions design={design} json="{}" works={false} dispatch={vi.fn()} />);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Print" }).disabled).toBe(true);
  });

  it("opens a file, or says it couldn't read it", async () => {
    const dispatch = vi.fn();
    render(<FileActions design={design} json="{}" works dispatch={dispatch} />);
    const input = screen.getByLabelText("Open JSON");
    fireEvent.change(input, { target: { files: [] } });
    expect(dispatch).not.toHaveBeenCalled();
    const file = new File(["{}"], "box.json", { type: "application/json" });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => {
      expect(dispatch).toHaveBeenCalledWith({ type: "open", text: "{}", name: "box.json" });
    });
    const broken = new File(["x"], "bad.json");
    Object.defineProperty(broken, "text", { value: () => Promise.reject(new Error("gone")) });
    fireEvent.change(input, { target: { files: [broken] } });
    await waitFor(() => {
      expect(dispatch).toHaveBeenLastCalledWith({
        type: "message",
        message: { text: "Could not read bad.json.", error: true },
      });
    });
  });
});

describe("OpenJson", () => {
  it("says when a file is picked, before it is read", async () => {
    const dispatch = vi.fn();
    const onPick = vi.fn();
    render(<OpenJson label="Open a design file" dispatch={dispatch} onPick={onPick} />);
    const input = screen.getByLabelText("Open a design file");
    fireEvent.change(input, { target: { files: [] } });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { files: [new File(["{}"], "box.json")] } });
    expect(onPick).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(dispatch).toHaveBeenCalledWith({ type: "open", text: "{}", name: "box.json" });
    });
  });
});
