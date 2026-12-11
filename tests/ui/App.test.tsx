import { act } from "@testing-library/react";
import type { BoundFunctions } from "@testing-library/react";
import { cleanup } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import type { queries } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { browserPreferences } from "dtaw-storage";
import { browserStore } from "dtaw-storage";
import { localStorageArea } from "dtaw-storage";
import type { DesignRecord } from "dtaw-storage";
import type { Design } from "../../src/core/design/design";
import { newDesign } from "../../src/core/design/design";
import { serializeCollection } from "../../src/core/document/collection";
import { serializeDocument } from "../../src/core/document/writeDocument";
import { App } from "../../src/ui/App";
import { DESIGN_APP } from "../../src/ui/designs/designApp";
import { START } from "../../src/ui/state/designer";
import { THEME_STORAGE_KEY } from "../../src/ui/theme/theme";
import { inches } from "../makeDesign";

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 0));
  window.localStorage.clear();
});

const store = browserStore(localStorageArea, DESIGN_APP);

function startDialog(): HTMLDialogElement {
  const found = document.querySelector("dialog.start");
  if (!(found instanceof HTMLDialogElement)) {
    throw new Error("No start dialog.");
  }
  return found;
}

async function renderApp(): Promise<ReturnType<typeof render>> {
  const rendered = render(<App />);
  await screen.findByRole("complementary", { name: "Controls" });
  return rendered;
}

async function keep(
  design: Design,
  name = "Kept",
  text = serializeDocument(design),
): Promise<DesignRecord> {
  const record = await store.save({ name, text });
  browserPreferences(localStorageArea, DESIGN_APP).setOpenId(record.id);
  return record;
}

function header(): BoundFunctions<typeof queries> {
  const found = document.querySelector("header.header");
  if (!(found instanceof HTMLElement)) {
    throw new Error("No header.");
  }
  return within(found);
}

function click(name: string): void {
  fireEvent.click(header().getByRole("button", { name }));
}

function saveStatus(): HTMLElement {
  const found = document.querySelector(".header-title [role=status]");
  if (!(found instanceof HTMLElement)) {
    throw new Error("No save status.");
  }
  return found;
}

function messageLine(): HTMLElement {
  const found = document.querySelector("p.status");
  if (!(found instanceof HTMLElement)) {
    throw new Error("No message line.");
  }
  return found;
}

function type(name: string, value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

function width(): string {
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value;
}

async function named(dialog: string, name: string, submit: string): Promise<void> {
  const shown = within(await screen.findByRole("dialog", { name: dialog }));
  fireEvent.change(shown.getByRole("textbox", { name: "Name" }), { target: { value: name } });
  fireEvent.click(shown.getByRole("button", { name: submit }));
}

async function choose(dialog: string, choice: string): Promise<void> {
  const shown = within(await screen.findByRole("dialog", { name: dialog }));
  fireEvent.click(shown.getByRole("button", { name: choice }));
}

async function savedNames(): Promise<ReadonlyArray<string>> {
  return (await store.list()).map(({ name }) => name);
}

async function createInWizard(name: string): Promise<HTMLDialogElement> {
  click("New");
  const shown = await screen.findByRole<HTMLDialogElement>("dialog", { name: "New design" });
  expect(shown.open).toBe(true);
  const wizard = within(shown);
  fireEvent.click(wizard.getByRole("button", { name: "Next" }));
  fireEvent.click(wizard.getByRole("radio", { name: "Millimeters" }));
  fireEvent.click(wizard.getByRole("button", { name: "Next" }));
  fireEvent.click(wizard.getByRole("button", { name: "Next" }));
  expect(wizard.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toMatch(
    /^Through, \d+ tails$/,
  );
  fireEvent.change(wizard.getByRole("textbox", { name: "Name" }), { target: { value: name } });
  fireEvent.click(wizard.getByRole("button", { name: "Create design" }));
  return shown;
}

async function answerTaken(choice: string): Promise<void> {
  const prompt = await waitFor(() => {
    const found = document.querySelector("dialog.dtaw-name-dialog");
    if (!(found instanceof HTMLElement)) {
      throw new Error("No name prompt.");
    }
    return found;
  });
  fireEvent.click(within(prompt).getByRole("button", { name: choice }));
}

describe("App", () => {
  it("shows every view of the starting design inside the scoped root", async () => {
    const { container } = await renderApp();
    expect(screen.getByRole("heading", { name: "Dovetail Designer" })).toBeTruthy();
    const root = container.firstElementChild;
    expect(root?.className).toBe("dovetail-designer");
    expect(root?.getAttribute("data-theme")).toBe("dark");
    expect(screen.getByRole("complementary", { name: "Controls" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "3D view" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Layout drawing" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "Pins and tails" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Printable layout", hidden: true })).toBeTruthy();
  });

  it("puts the views first and the controls after them", async () => {
    await renderApp();
    const views = screen.getByRole("main");
    const controls = screen.getByRole("complementary", { name: "Controls" });
    expect(views.nextElementSibling).toBe(controls);
  });

  it("offers a new design or a file when nothing opens, and keeps the sample on close", async () => {
    await renderApp();
    expect(screen.getByRole("dialog", { name: "Start a design" })).toBe(startDialog());
    expect(startDialog().open).toBe(true);
    expect(document.activeElement?.textContent).toBe("New design");
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    expect(startDialog().open).toBe(false);
    expect(width()).toBe("6″");
    expect(header().getByRole("button", { name: "Rename Untitled" })).toBeTruthy();
  });

  it("opens straight to the design open on the last visit", async () => {
    await keep(newDesign(100, "mm"));
    await renderApp();
    expect(document.querySelector("dialog.start")).toBeNull();
    expect(width()).toBe("100 mm");
    expect(header().getByRole("button", { name: "Rename Kept" })).toBeTruthy();
  });

  it("starts the wizard from the start dialog", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "New design" }));
    expect(startDialog().open).toBe(false);
    expect(screen.getByRole<HTMLDialogElement>("dialog", { name: "New design" }).open).toBe(true);
    expect(screen.getByText("Step 1 of 4: Joint")).toBeTruthy();
  });

  it("opens a design file from the start dialog, saved under the file's name", async () => {
    await renderApp();
    const file = new File([serializeDocument(newDesign(100, "mm"))], "box.json");
    fireEvent.change(within(startDialog()).getByLabelText("Open file…"), {
      target: { files: [file] },
    });
    expect(await header().findByRole("button", { name: "Rename box" })).toBeTruthy();
    expect(startDialog().open).toBe(false);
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
    expect(messageLine().className).toBe("status level-ok");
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
    expect(header().getByRole("img", { name: "Unsaved changes" })).toBeTruthy();
    click("Save");
    const field = within(await screen.findByRole("dialog", { name: "Save design as" }));
    expect(field.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Untitled");
    await named("Save design as", "Drawer", "Save");
    expect(await header().findByRole("button", { name: "Rename Drawer" })).toBeTruthy();
    expect(saveStatus().textContent).toBe("Saved");
    unmount();
    await renderApp();
    expect(width()).toBe("8″");
    expect(document.querySelector("dialog.start")).toBeNull();
  });

  it("starts afresh when the saved design can't be read", async () => {
    await keep(START, "Broken", "{ nope");
    await renderApp();
    expect(width()).toBe("6″");
    expect(header().getByRole("alert").textContent).toMatch(/^Could not open “Broken”: /);
  });

  it("dims the last good views while the design doesn't work, showing its problem over them", async () => {
    await renderApp();
    type("Width", "1/4");
    expect(screen.getByRole("main").className).toBe("views stale");
    const view = screen.getByRole("region", { name: "3D view" });
    expect(within(view).getByRole("alert").textContent).toMatch(/^Pins add up to/);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    type("Width", "0");
    expect(within(view).queryByRole("alert")).toBeNull();
    expect(screen.getByRole("region", { name: "Layout drawing" })).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Print" }).disabled).toBe(true);
  });

  it("shows nothing until a saved design that doesn't work is fixed", async () => {
    await keep(newDesign(inches(0.25), "in"));
    await renderApp();
    expect(screen.getByText("Nothing to show until the design works.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/^Pins add up to/);
    type("Width", "0");
    expect(screen.getByRole("alert").textContent).toBe("Must be greater than zero");
    expect(screen.queryByRole("button", { name: "Print" })).toBeNull();
    type("Width", "6");
    expect(screen.getByRole("region", { name: "Layout drawing" })).toBeTruthy();
  });

  it("opens a saved design with too many tails, saying why it doesn't work", async () => {
    await keep({ ...START, layout: { type: "even", tails: 4294967296 } });
    await renderApp();
    expect(screen.getByText("Nothing to show until the design works.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Must be at most 1000");
  });

  it("switches and keeps the theme", async () => {
    const { container } = await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Light mode" }));
    expect(container.firstElementChild?.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("marks the drawing with the dimensions, the running distances or nothing", async () => {
    const { container } = await renderApp();
    const drawing = (): Element | null => container.querySelector(".layout-svg");
    expect(drawing()?.querySelector(".dimensions")).not.toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Distances from the top edge" }));
    expect(drawing()?.querySelector(".dimensions")).toBeNull();
    expect(drawing()?.querySelector(".distances")).not.toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "None" }));
    expect([...(drawing()?.querySelectorAll("text") ?? [])].map((t) => t.textContent)).toEqual([
      "Dotted areas are the pin board",
    ]);
    const printed = container.querySelector(".print-template");
    expect(printed?.querySelector(".distances, .dimensions")).toBeNull();
  });

  it("names the printed page after the design, and puts the title back after", async () => {
    document.title = "Dovetail Designer";
    const { unmount } = await renderApp();
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.title).toBe("through-even-6in-layout");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("Dovetail Designer");
    unmount();
  });

  it("keeps an error until it is dismissed", async () => {
    await renderApp();
    const file = new File(["{}"], "bad.json");
    fireEvent.change(within(startDialog()).getByLabelText("Open file…"), {
      target: { files: [file] },
    });
    await waitFor(() => {
      expect(messageLine().textContent).toBe("That file isn’t a dovetail design or backup.");
    });
    expect(messageLine().className).toBe("status level-err");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(messageLine().textContent).toBe("");
  });

  it("says when a file can't be read", async () => {
    await renderApp();
    const broken = new File(["x"], "gone.json");
    Object.defineProperty(broken, "text", { value: () => Promise.reject(new Error("gone")) });
    fireEvent.change(within(startDialog()).getByLabelText("Open file…"), {
      target: { files: [broken] },
    });
    await waitFor(() => {
      expect(messageLine().textContent).toBe("Could not read gone.json.");
    });
  });

  it("starts a new design in the wizard from the header, under the name given", async () => {
    await keep(START);
    await renderApp();
    const wizard = await createInWizard("Kept");
    await answerTaken("Keep both");
    expect(await header().findByRole("button", { name: "Rename Kept (2)" })).toBeTruthy();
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
    expect(header().getByRole("button", { name: "Rename Kept" })).toBeTruthy();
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
    expect(shown.getByText("Step 4 of 4: Name")).toBeTruthy();
    expect(shown.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Kept");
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
    expect(await dialog.findByText("Kept")).toBeTruthy();
  });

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
    expect(await header().findByRole("button", { name: "Rename Untitled" })).toBeTruthy();
    expect(width()).toBe("6″");
    expect(document.querySelector("dialog.start")).toBeNull();
    expect(await store.list()).toEqual([]);
  });

  it("renames the open design in place, or with Rename", async () => {
    await keep(START, "Kept");
    await renderApp();
    expect(saveStatus().textContent).toBe("Saved");
    fireEvent.click(header().getByRole("button", { name: "Rename Kept" }));
    const field = header().getByRole("textbox", { name: "Design name" });
    fireEvent.change(field, { target: { value: "Drawer" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(await header().findByRole("button", { name: "Rename Drawer" })).toBeTruthy();
    expect(await savedNames()).toEqual(["Drawer"]);
    click("Rename");
    await named("Rename design", "Chest", "Rename");
    expect(await header().findByRole("button", { name: "Rename Chest" })).toBeTruthy();
  });

  it("saves the untitled sample under a name given in place", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    fireEvent.click(header().getByRole("button", { name: "Rename Untitled" }));
    const field = header().getByRole("textbox", { name: "Design name" });
    fireEvent.change(field, { target: { value: "Drawer" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(await header().findByRole("button", { name: "Rename Drawer" })).toBeTruthy();
    expect(await savedNames()).toEqual(["Drawer"]);
  });

  it("saves a copy with Save as, the original keeping its last saved state", async () => {
    const kept = await keep(START, "Kept");
    await renderApp();
    type("Width", "8");
    click("Save as");
    await named("Save design as", "Wide", "Save");
    expect(await header().findByRole("button", { name: "Rename Wide" })).toBeTruthy();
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

  it("prints, and offers the theme as an icon button", async () => {
    const print = vi.fn();
    Object.defineProperty(window, "print", { value: print, configurable: true });
    await renderApp();
    const layout = screen.getByRole("region", { name: "Layout drawing" });
    fireEvent.click(within(layout).getByRole("button", { name: "Print" }));
    expect(print).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Light mode" }).textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Save JSON" })).toBeNull();
    expect(screen.queryByLabelText("Open JSON")).toBeNull();
  });
});
