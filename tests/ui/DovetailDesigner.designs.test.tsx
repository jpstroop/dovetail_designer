import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { newDesign } from "../../src/core/design/design";
import { designFileName } from "../../src/core/design/designFileName";
import { serializeCollection } from "../../src/core/document/collection";
import { serializeDocument } from "../../src/core/document/writeDocument";
import { START } from "../../src/ui/state/designer";
import { answerTaken } from "../support/app";
import { choose } from "../support/app";
import { cleanUpApp } from "../support/app";
import { click } from "../support/app";
import { createInWizard } from "../support/app";
import { header } from "../support/app";
import { keep } from "../support/app";
import { messageLine } from "../support/app";
import { named } from "../support/app";
import { renderApp } from "../support/app";
import { saveStatus } from "../support/app";
import { savedNames } from "../support/app";
import { startDialog } from "../support/app";
import { store } from "../support/app";
import { type } from "../support/app";
import { width } from "../support/app";

afterEach(cleanUpApp);

describe("DovetailDesigner with saved designs", () => {
  it("opens straight to the design open on the last visit", async () => {
    await keep(newDesign(100, "mm"));
    await renderApp();
    expect(document.querySelector("dialog.start")).toBeNull();
    expect(width()).toBe("100 mm");
    header().getByRole("button", { name: "Rename Kept" });
  });

  it("starts the wizard from the start dialog", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "New design" }));
    expect(startDialog().open).toBe(false);
    expect(screen.getByRole<HTMLDialogElement>("dialog", { name: "New design" }).open).toBe(true);
    screen.getByText("Step 1 of 4: Joint");
  });

  it("opens a design file from the start dialog, saved under the file's name", async () => {
    await renderApp();
    const file = new File([serializeDocument(newDesign(100, "mm"))], "box.json");
    fireEvent.change(within(startDialog()).getByLabelText("Open file…"), {
      target: { files: [file] },
    });
    await header().findByRole("button", { name: "Rename box" });
    expect(document.querySelector("dialog.start")).toBeNull();
    expect(width()).toBe("100 mm");
    expect(await savedNames()).toEqual(["box"]);
  });

  it("reports a restored backup for a while", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await renderApp();
    const backup = serializeCollection([
      { name: "Chest", saved: "2026-12-01T10:00:00.000Z", document: newDesign(100, "mm") },
    ]);
    fireEvent.change(within(startDialog()).getByLabelText("Open file…"), {
      target: { files: [new File([backup], "backup.json")] },
    });
    await waitFor(() => {
      expect(messageLine().textContent).toBe("Added 1 design: “Chest”.");
    });
    expect(messageLine().className).toBe("dtaw-message dtaw-level-ok");
    expect(width()).toBe("100 mm");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(messageLine().textContent).toBe("");
  });

  it("saves changes with Save and opens the same design next time", async () => {
    const { unmount } = await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    expect(saveStatus().textContent).toBe("Not saved");
    expect(header().getByRole<HTMLButtonElement>("button", { name: "Save" }).disabled).toBe(true);
    type("Width", "8");
    header().getByRole("img", { name: "Unsaved changes" });
    click("Save");
    const field = within(await screen.findByRole("dialog", { name: "Save design as" }));
    expect(field.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Untitled");
    await named("Save design as", "Drawer", "Save");
    await header().findByRole("button", { name: "Rename Drawer" });
    expect(saveStatus().textContent).toBe("Saved");
    unmount();
    await renderApp();
    expect(width()).toBe('8"');
    expect(document.querySelector("dialog.start")).toBeNull();
  });

  it("starts afresh when the saved design can't be read", async () => {
    await keep(START, "Broken", "{ nope");
    await renderApp();
    expect(width()).toBe('6"');
    expect(header().getByRole("alert").textContent).toMatch(/^Could not open “Broken”: /);
  });

  it.each([
    ["Open file…", "box.json", "{ nope", /^Could not open .*box\.json.*: not valid JSON/],
    [
      "Open file…",
      "box.json",
      '{"format": "dovetail-design", "version": 1, "width": true}',
      /^Could not open .*box\.json.*: width: /,
    ],
    [
      "Restore…",
      "backup.json",
      "[]",
      /^Could not restore .*backup\.json.*: .*must be a JSON object/,
    ],
  ])("says why a file given to %s can't be read: %s %s", async (picker, name, text, problem) => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    click("Open");
    const dialog = within(await screen.findByRole("dialog", { name: "Open design" }));
    fireEvent.change(dialog.getByLabelText(picker), {
      target: { files: [new File([text], name)] },
    });
    await waitFor(() => {
      expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toContainEqual(
        expect.stringMatching(problem),
      );
    });
    expect(width()).toBe('6"');
  });

  it("starts a new design in the wizard from the header, under the name given", async () => {
    await keep(START);
    await renderApp();
    const wizard = await createInWizard("Kept");
    await answerTaken("Keep both");
    await header().findByRole("button", { name: "Rename Kept (2)" });
    expect(wizard.open).toBe(false);
    expect(screen.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(await savedNames()).toEqual(["Kept (2)", "Kept"]);
  });

  it("replaces a design of the same name from the wizard and closes it", async () => {
    await keep(START);
    await renderApp();
    const wizard = await createInWizard("Kept");
    await answerTaken("Replace");
    await waitFor(() => {
      expect(wizard.open).toBe(false);
    });
    header().getByRole("button", { name: "Rename Kept" });
    expect(screen.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(await savedNames()).toEqual(["Kept"]);
  });

  it("keeps the wizard open with its choices when a taken name is answered with Cancel", async () => {
    await keep(START);
    await renderApp();
    const wizard = await createInWizard("Kept");
    await answerTaken("Cancel");
    await waitFor(() => {
      expect(document.querySelector("dialog.dtaw-name-dialog")).toBeNull();
    });
    expect(wizard.open).toBe(true);
    const shown = within(wizard);
    shown.getByText("Step 4 of 4: Name");
    expect(shown.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Kept");
    fireEvent.click(shown.getByRole("button", { name: "Back" }));
    fireEvent.click(shown.getByRole("button", { name: "Back" }));
    fireEvent.click(shown.getByRole("button", { name: "Back" }));
    expect(shown.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(await savedNames()).toEqual(["Kept"]);
  });

  it("asks before losing changes to start a new design", async () => {
    await keep(START);
    await renderApp();
    type("Width", "8");
    click("New");
    await choose("Unsaved changes", "Cancel");
    const wizard = document.querySelector("dialog.wizard-dialog");
    if (!(wizard instanceof HTMLDialogElement)) {
      throw new Error("No wizard.");
    }
    expect(wizard.open).toBe(false);
    click("New");
    await choose("Unsaved changes", "Don’t save");
    await waitFor(() => {
      expect(wizard.open).toBe(true);
    });
  });

  it("lists the saved designs under Open", async () => {
    await keep(START, "Kept");
    await renderApp();
    click("Open");
    const dialog = within(await screen.findByRole("dialog", { name: "Open design" }));
    await dialog.findByText("Kept");
  });

  it.each(["Chest corners", "Café chest, No. 2", "Résumé box", "日本"])(
    "downloads the design named %j under the core's file name for it",
    async (name) => {
      await keep(START, name);
      Object.defineProperty(URL, "createObjectURL", { value: () => "blob:", configurable: true });
      Object.defineProperty(URL, "revokeObjectURL", { value: () => undefined, configurable: true });
      const downloads: Array<string> = [];
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        downloads.push(this.download);
      });
      await renderApp();
      click("Open");
      const dialog = within(await screen.findByRole("dialog", { name: "Open design" }));
      fireEvent.click(await dialog.findByRole("button", { name: `Download “${name}”` }));
      await waitFor(() => {
        expect(downloads).toEqual([designFileName(name)]);
      });
    },
  );

  it("shows storage that is full in the header", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    type("Width", "8");
    click("Save");
    await named("Save design as", "Drawer", "Save");
    expect((await header().findByRole("alert")).textContent).toMatch(/storage is full/);
    expect(saveStatus().textContent).toBe("Not saved");
  });

  it("goes back to the sample, untitled, when the open design is deleted", async () => {
    await keep(newDesign(100, "mm"), "Only");
    await renderApp();
    click("Delete");
    await choose("Delete design", "Delete");
    await header().findByRole("button", { name: "Rename Untitled" });
    expect(width()).toBe('6"');
    expect(document.querySelector("dialog.start")).toBeNull();
    expect(await store.list()).toEqual([]);
  });

  it("doesn't offer the start dialog again when a design saved from the sample is deleted", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    type("Width", "8");
    click("Save");
    await named("Save design as", "Drawer", "Save");
    await header().findByRole("button", { name: "Rename Drawer" });
    expect(document.querySelector("dialog.start")).toBeNull();
    click("Delete");
    await choose("Delete design", "Delete");
    await header().findByRole("button", { name: "Rename Untitled" });
    expect(document.querySelector("dialog.start")).toBeNull();
  });

  it("renames the open design in place, or with Rename", async () => {
    await keep(START, "Kept");
    await renderApp();
    expect(saveStatus().textContent).toBe("Saved");
    fireEvent.click(header().getByRole("button", { name: "Rename Kept" }));
    const field = header().getByRole("textbox", { name: "Design name" });
    fireEvent.change(field, { target: { value: "Drawer" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await header().findByRole("button", { name: "Rename Drawer" });
    expect(await savedNames()).toEqual(["Drawer"]);
    click("Rename");
    await named("Rename design", "Chest", "Rename");
    await header().findByRole("button", { name: "Rename Chest" });
  });

  it("saves the untitled sample under a name given in place", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    fireEvent.click(header().getByRole("button", { name: "Rename Untitled" }));
    const field = header().getByRole("textbox", { name: "Design name" });
    fireEvent.change(field, { target: { value: "Drawer" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await header().findByRole("button", { name: "Rename Drawer" });
    expect(await savedNames()).toEqual(["Drawer"]);
  });

  it("saves a copy with Save as, the original keeping its last saved state", async () => {
    const kept = await keep(START, "Kept");
    await renderApp();
    type("Width", "8");
    click("Save as");
    await named("Save design as", "Wide", "Save");
    await header().findByRole("button", { name: "Rename Wide" });
    const [copy] = await store.list();
    expect(copy?.name).toBe("Wide");
    expect((await store.load(kept.id)).text).toBe(serializeDocument(START));
    expect((await store.load(copy?.id ?? "")).text).not.toBe(serializeDocument(START));
  });

  it("saves changes as they pause with Autosave on", async () => {
    await keep(START, "Kept");
    await renderApp();
    const autosave = header().getByRole<HTMLInputElement>("checkbox", { name: "Autosave" });
    expect(autosave.checked).toBe(false);
    fireEvent.click(autosave);
    type("Width", "8");
    expect(saveStatus().textContent).toBe("Saving…");
    await waitFor(() => {
      expect(saveStatus().textContent).toBe("Saved");
    });
    expect((await store.list())[0]?.name).toBe("Kept");
  });
});
