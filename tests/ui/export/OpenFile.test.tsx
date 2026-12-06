import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { OpenFile } from "../../../src/ui/export/OpenFile";
import { unreadable } from "../../../src/ui/export/OpenFile";

describe("OpenFile", () => {
  it("gives a picked file's text and name, saying when one is picked", async () => {
    const onText = vi.fn();
    const onPick = vi.fn();
    render(<OpenFile onText={onText} onUnreadable={vi.fn()} onPick={onPick} />);
    const input = screen.getByLabelText("Open file…");
    expect(input.parentElement?.title).toBe("Open a design file or a backup");
    fireEvent.change(input, { target: { files: [] } });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { files: [new File(["{}"], "box.json")] } });
    expect(onPick).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(onText).toHaveBeenCalledWith("{}", "box.json");
    });
  });

  it("names a file it can't read", async () => {
    const onUnreadable = vi.fn();
    render(<OpenFile onText={vi.fn()} onUnreadable={onUnreadable} />);
    const broken = new File(["x"], "bad.json");
    Object.defineProperty(broken, "text", { value: () => Promise.reject(new Error("gone")) });
    fireEvent.change(screen.getByLabelText("Open file…"), { target: { files: [broken] } });
    await waitFor(() => {
      expect(onUnreadable).toHaveBeenCalledWith("bad.json");
    });
    expect(unreadable("bad.json")).toBe("Could not read bad.json.");
  });
});
