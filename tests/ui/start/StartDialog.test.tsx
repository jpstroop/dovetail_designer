import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { JSX } from "react";
import { useState } from "react";
import { useDesignStorage } from "dtaw-common";
import type { StatusMessage } from "dtaw-common";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { serializeCollection } from "../../../src/core/document/collection";
import { serializeDocument } from "../../../src/core/document/writeDocument";
import { DESIGN_APP } from "../../../src/ui/designs/designApp";
import { StartDialog } from "../../../src/ui/start/StartDialog";
import { pressEscape } from "../../support/pressEscape";

function Started({
  onNew,
  onMessage,
}: {
  readonly onNew: () => void;
  readonly onMessage: (message: StatusMessage) => void;
}): JSX.Element {
  const [design, setDesign] = useState<Design>(DESIGN_APP.defaults);
  const storage = useDesignStorage({ app: DESIGN_APP, document: design, setDocument: setDesign });
  return (
    <>
      <p className="open-name">{storage.name}</p>
      <p className="open-width">{design.width}</p>
      <StartDialog storage={storage} onNew={onNew} onMessage={onMessage} />
    </>
  );
}

function dialog(): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
}

function shown(): { readonly onNew: () => void; readonly onMessage: (m: StatusMessage) => void } {
  const props = { onNew: vi.fn(), onMessage: vi.fn() };
  render(<Started {...props} />);
  return props;
}

function pick(name: string, text: string | undefined): void {
  const file = new File([text ?? ""], name);
  if (text === undefined) {
    Object.defineProperty(file, "text", { value: () => Promise.reject(new Error("gone")) });
  }
  fireEvent.change(screen.getByLabelText("Open file…"), { target: { files: [file] } });
}

function openName(): string | null | undefined {
  return document.querySelector(".open-name")?.textContent;
}

describe("StartDialog", () => {
  it("opens with New design focused and explains itself", () => {
    shown();
    expect(screen.getByRole("dialog", { name: "Start a design" })).toBe(dialog());
    expect(dialog().open).toBe(true);
    expect(dialog().className).toBe("dtaw-dialog dtaw-dialog-narrow start");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "New design" }));
    const hint = document.getElementById(dialog().getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toMatch(/^Start a new design, or open a design file or a backup\./);
  });

  it("closes and starts a new design", () => {
    const { onNew } = shown();
    fireEvent.click(screen.getByRole("button", { name: "New design" }));
    expect(dialog().open).toBe(false);
    expect(onNew).toHaveBeenCalledOnce();
  });

  it("closes and opens a design file as a saved design named after it", async () => {
    shown();
    pick("box.json", serializeDocument(newDesign(100, "mm")));
    await waitFor(() => {
      expect(openName()).toBe("box");
    });
    expect(dialog().open).toBe(false);
    expect(document.querySelector(".open-width")?.textContent).toBe("100");
  });

  it("restores a backup, saying what it added", async () => {
    const { onMessage } = shown();
    const backup = serializeCollection([
      { name: "Chest", saved: "2026-12-01T10:00:00.000Z", document: newDesign(100, "mm") },
    ]);
    pick("backup.json", backup);
    await waitFor(() => {
      expect(onMessage).toHaveBeenCalledWith({ text: "Added 1 design: “Chest”.", error: false });
    });
    expect(openName()).toBe("Chest");
  });

  it("says nothing more when a backup can't be restored", async () => {
    const { onMessage } = shown();
    pick("old.json", '{"format": "dovetail-designs", "version": 1}');
    await waitFor(() => {
      expect(dialog().open).toBe(false);
    });
    await Promise.resolve();
    expect(onMessage).not.toHaveBeenCalled();
  });

  it("says when a file is neither a design nor a backup, or can't be read", async () => {
    const { onMessage } = shown();
    pick("notes.json", "{}");
    await waitFor(() => {
      expect(onMessage).toHaveBeenCalledWith({
        text: "That file isn’t a dovetail design or backup.",
        error: true,
      });
    });
    expect(dialog().open).toBe(false);
    pick("bad.json", undefined);
    await waitFor(() => {
      expect(onMessage).toHaveBeenLastCalledWith({ text: "Could not read bad.json.", error: true });
    });
  });

  it.each([
    [
      "Close",
      (): void => {
        fireEvent.click(screen.getByRole("button", { name: "Close" }));
      },
    ],
    [
      "Escape",
      (): void => {
        pressEscape(dialog());
      },
    ],
    [
      "a press outside the panel",
      (): void => {
        fireEvent.click(dialog());
      },
    ],
  ])("closes without a choice from %s", (_, close) => {
    const { onNew, onMessage } = shown();
    fireEvent.click(screen.getByText(/^Start a new design/));
    expect(dialog().open).toBe(true);
    close();
    expect(dialog().open).toBe(false);
    expect(onNew).not.toHaveBeenCalled();
    expect(onMessage).not.toHaveBeenCalled();
  });
});
