import { act } from "@testing-library/react";
import { cleanup } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../src/core/design/design";
import { newDesign } from "../../src/core/design/design";
import { serializeDocument } from "../../src/core/document/writeDocument";
import { App } from "../../src/ui/App";
import { START } from "../../src/ui/state/designer";
import { localDesignStore } from "../../src/ui/state/localDesignStore";
import { THEME_STORAGE_KEY } from "../../src/ui/theme/theme";
import { inches } from "../makeDesign";

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 0));
  window.localStorage.clear();
});

function startDialog(): HTMLDialogElement {
  const found = document.querySelector("dialog.start");
  if (!(found instanceof HTMLDialogElement)) throw new Error("No start dialog.");
  return found;
}

async function renderApp(): Promise<ReturnType<typeof render>> {
  const rendered = render(<App />);
  await screen.findByRole("complementary", { name: "Controls" });
  return rendered;
}

async function keep(design: Design, name = "Kept"): Promise<void> {
  await localDesignStore(window.localStorage).save({ name, text: serializeDocument(design) });
}

function saveStatus(): HTMLElement {
  const found = document.querySelector(".header-title [role=status]");
  if (!(found instanceof HTMLElement)) throw new Error("No save status.");
  return found;
}

async function myDesigns(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole("button", { name: "My designs" }));
  const dialog = screen.getByRole("dialog", { name: "My designs" });
  await within(dialog).findByText(/^No designs are saved yet\.$|Changed/);
  return dialog;
}

function messageLine(): HTMLElement {
  const found = document.querySelector("p.status");
  if (!(found instanceof HTMLElement)) throw new Error("No message line.");
  return found;
}

function type(name: string, value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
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

  it("offers a new design or a file when nothing is saved, and keeps the sample on close", async () => {
    await renderApp();
    expect(screen.getByRole("dialog", { name: "Start a design" })).toBe(startDialog());
    expect(startDialog().open).toBe(true);
    expect(document.activeElement?.textContent).toBe("New design");
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    expect(startDialog().open).toBe(false);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("6″");
  });

  it("opens straight to a saved design", async () => {
    await keep(newDesign(100, "mm"));
    await renderApp();
    expect(document.querySelector("dialog.start")).toBeNull();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("100 mm");
  });

  it("starts the wizard from the start dialog", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "New design" }));
    expect(startDialog().open).toBe(false);
    expect(screen.getByRole<HTMLDialogElement>("dialog", { name: "New design" }).open).toBe(true);
    expect(screen.getByText("Step 1 of 4: Joint")).toBeTruthy();
  });

  it("opens a design file from the start dialog", async () => {
    await renderApp();
    const file = new File([serializeDocument(newDesign(100, "mm"))], "box.json");
    fireEvent.change(within(startDialog()).getByLabelText("Open file…"), {
      target: { files: [file] },
    });
    expect(startDialog().open).toBe(false);
    await waitFor(() => {
      expect(messageLine().textContent).toBe("Opened box.json.");
    });
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("100 mm");
  });

  it("keeps the design in this browser and starts from it", async () => {
    const { unmount } = await renderApp();
    type("Width", "8");
    unmount();
    await waitFor(async () => {
      expect(await localDesignStore(window.localStorage).list()).toHaveLength(1);
    });
    await renderApp();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("8″");
    expect(document.querySelector("dialog.start")).toBeNull();
  });

  it("starts afresh when the saved design can't be read", async () => {
    await localDesignStore(window.localStorage).save({ name: "Broken", text: "{ nope" });
    await renderApp();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("6″");
    expect(messageLine().textContent).toMatch(/^Could not open “Broken”: /);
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

  it("reports an opened file for a while", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await renderApp();
    const dialog = await myDesigns();
    const file = new File([serializeDocument(newDesign(100, "mm"))], "box.json");
    fireEvent.change(within(dialog).getByLabelText("Open file…"), { target: { files: [file] } });
    await waitFor(() => {
      expect(messageLine().textContent).toBe("Opened box.json.");
    });
    expect(messageLine().className).toBe("status level-ok");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("100 mm");
    expect(screen.getByRole("button", { name: "Rename box" })).toBeTruthy();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(messageLine().textContent).toBe("");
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

  it("starts a new design from the header", async () => {
    await keep(START);
    await renderApp();
    const header = within(screen.getByRole("banner"));
    fireEvent.click(header.getByRole("button", { name: "New design" }));
    expect(screen.getByRole<HTMLDialogElement>("dialog", { name: "New design" }).open).toBe(true);
  });

  it("makes a new saved design with the wizard, under the name given", async () => {
    await keep(START);
    await renderApp();
    const dialog = await myDesigns();
    fireEvent.click(within(dialog).getByRole("button", { name: "New design" }));
    const wizard = within(screen.getByRole("dialog", { name: "New design" }));
    fireEvent.click(wizard.getByRole("button", { name: "Next" }));
    fireEvent.click(wizard.getByRole("radio", { name: "Millimeters" }));
    fireEvent.click(wizard.getByRole("button", { name: "Next" }));
    fireEvent.click(wizard.getByRole("button", { name: "Next" }));
    fireEvent.change(wizard.getByRole("textbox", { name: "Name" }), {
      target: { value: "Kept" },
    });
    fireEvent.click(wizard.getByRole("button", { name: "Create design" }));
    await waitFor(() => {
      expect(messageLine().textContent).toBe("New design ready.");
    });
    expect(screen.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    const names = (await localDesignStore(window.localStorage).list()).map(({ name }) => name);
    expect(names).toEqual(["Kept (2)", "Kept"]);
    expect(screen.getByRole("button", { name: "Rename Kept (2)" })).toBeTruthy();
  });

  it("lists the saved designs under My designs", async () => {
    await keep(START, "Kept");
    await renderApp();
    const dialog = await myDesigns();
    expect(within(dialog).getByText("Kept")).toBeTruthy();
  });

  it("shows storage that is full over the 3D view", async () => {
    await renderApp();
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    type("Width", "8");
    window.dispatchEvent(new Event("pagehide"));
    const view = screen.getByRole("region", { name: "3D view" });
    await waitFor(() => {
      expect(within(view).getByRole("alert").textContent).toMatch(/storage is full/);
    });
  });

  it("starts again when the last saved design is deleted", async () => {
    await keep(newDesign(100, "mm"), "Only");
    await renderApp();
    expect(document.querySelector("dialog.start")).toBeNull();
    const dialog = await myDesigns();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(startDialog().open).toBe(true);
    });
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("6″");
    expect(screen.getByText("Sample")).toBeTruthy();
  });

  it("shows the open design's name, renames it in place, and says whether it is saved", async () => {
    await keep(START, "Kept");
    await renderApp();
    const name = screen.getByRole("button", { name: "Rename Kept" });
    expect(name.textContent).toBe("Kept");
    expect(saveStatus().textContent).toBe("Saved");
    type("Width", "8");
    expect(saveStatus().textContent).toBe("Saving…");
    window.dispatchEvent(new Event("pagehide"));
    await waitFor(() => {
      expect(saveStatus().textContent).toBe("Saved");
    });
    fireEvent.click(name);
    const field = screen.getByRole("textbox", { name: "Design name" });
    fireEvent.change(field, { target: { value: "Drawer" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(await screen.findByRole("button", { name: "Rename Drawer" })).toBeTruthy();
    expect((await localDesignStore(window.localStorage).list())[0]?.name).toBe("Drawer");
  });

  it("saves a copy as new from the header and opens its name to type over", async () => {
    await keep(START, "Kept");
    await renderApp();
    type("Width", "8");
    fireEvent.click(
      within(screen.getByRole("banner")).getByRole("button", { name: "Save as new" }),
    );
    const field = await screen.findByRole<HTMLInputElement>("textbox", { name: "Design name" });
    expect(field.value).toBe("Kept (2)");
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 8]);
    const store = localDesignStore(window.localStorage);
    const [copy, kept] = await store.list();
    expect([copy?.name, kept?.name]).toEqual(["Kept (2)", "Kept"]);
    const original = await store.load(kept?.id ?? "");
    expect(original).not.toBe(serializeDocument(START));
    await expect(store.load(copy?.id ?? "")).resolves.toBe(original);
    fireEvent.change(field, { target: { value: "Wide" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(await screen.findByRole("button", { name: "Rename Wide" })).toBeTruthy();
  });

  it("leaves the name closed when a copy can't be saved", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    fireEvent.click(screen.getByRole("button", { name: "Save as new" }));
    const view = screen.getByRole("region", { name: "3D view" });
    await waitFor(() => {
      expect(within(view).getByRole("alert").textContent).toMatch(/storage is full/);
    });
    expect(screen.getByText("Sample")).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Design name" })).toBeNull();
  });

  it("shows the sample as not saved until it changes, then says what it was saved as", async () => {
    await renderApp();
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    expect(screen.getByText("Sample")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Rename/ })).toBeNull();
    expect(saveStatus().textContent).toBe("Not saved");
    type("Width", "8");
    window.dispatchEvent(new Event("pagehide"));
    await waitFor(() => {
      expect(messageLine().textContent).toMatch(
        /^Saved as “Through, \d+ tails”\. Click the name to rename it\.$/,
      );
    });
    expect(screen.getByRole("button", { name: /^Rename Through, \d+ tails$/ })).toBeTruthy();
    expect(saveStatus().textContent).toBe("Saved");
  });

  it("says a change failed to save", async () => {
    await keep(START, "Kept");
    await renderApp();
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    type("Width", "8");
    window.dispatchEvent(new Event("pagehide"));
    await waitFor(() => {
      expect(saveStatus().textContent).toBe("Not saved");
    });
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
