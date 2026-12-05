import { act } from "@testing-library/react";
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
import { newDesign } from "../../src/core/design/design";
import { serializeDocument } from "../../src/core/document/writeDocument";
import { App } from "../../src/ui/App";
import { START } from "../../src/ui/state/designer";
import { DESIGN_STORAGE_KEY } from "../../src/ui/state/designStorage";
import { THEME_STORAGE_KEY } from "../../src/ui/theme/theme";
import { inches } from "../makeDesign";

afterEach(() => {
  vi.useRealTimers();
});

function startDialog(): HTMLDialogElement {
  const found = document.querySelector("dialog.start");
  if (!(found instanceof HTMLDialogElement)) throw new Error("No start dialog.");
  return found;
}

function type(name: string, value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

describe("App", () => {
  it("shows every view of the starting design inside the scoped root", () => {
    const { container } = render(<App />);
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

  it("puts the views first and the controls after them", () => {
    render(<App />);
    const views = screen.getByRole("main");
    const controls = screen.getByRole("complementary", { name: "Controls" });
    expect(views.nextElementSibling).toBe(controls);
  });

  it("offers a new design or a file when nothing is saved, and keeps the sample on close", () => {
    render(<App />);
    expect(screen.getByRole("dialog", { name: "Start a design" })).toBe(startDialog());
    expect(startDialog().open).toBe(true);
    expect(document.activeElement?.textContent).toBe("New design");
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    expect(startDialog().open).toBe(false);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("6″");
  });

  it("opens straight to a saved design", () => {
    window.localStorage.setItem(DESIGN_STORAGE_KEY, serializeDocument(START));
    render(<App />);
    expect(document.querySelector("dialog.start")).toBeNull();
  });

  it("starts the wizard from the start dialog", () => {
    render(<App />);
    fireEvent.click(within(startDialog()).getByRole("button", { name: "New design" }));
    expect(startDialog().open).toBe(false);
    expect(screen.getByRole<HTMLDialogElement>("dialog", { name: "New design" }).open).toBe(true);
    expect(screen.getByText("Step 1")).toBeTruthy();
  });

  it("opens a design file from the start dialog", async () => {
    render(<App />);
    const file = new File([serializeDocument(newDesign(100, "mm"))], "box.json");
    fireEvent.change(within(startDialog()).getByLabelText("Open a design file"), {
      target: { files: [file] },
    });
    expect(startDialog().open).toBe(false);
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("Opened box.json.");
    });
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("100 mm");
  });

  it("keeps the design in this browser and starts from it", () => {
    const { unmount } = render(<App />);
    type("Width", "8");
    const saved = window.localStorage.getItem(DESIGN_STORAGE_KEY);
    expect(saved).toMatch(/"width": "8"/);
    unmount();
    render(<App />);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("8″");
    expect(document.querySelector("dialog.start")).toBeNull();
  });

  it("starts afresh when the saved design can't be read", () => {
    window.localStorage.setItem(DESIGN_STORAGE_KEY, "{ nope");
    render(<App />);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("6″");
  });

  it("dims the last good views while the design doesn't work, showing its problem over them", () => {
    render(<App />);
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

  it("shows nothing until a saved design that doesn't work is fixed", () => {
    window.localStorage.setItem(
      DESIGN_STORAGE_KEY,
      serializeDocument(newDesign(inches(0.25), "in")),
    );
    render(<App />);
    expect(screen.getByText("Nothing to show until the design works.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/^Pins add up to/);
    type("Width", "0");
    expect(screen.getByRole("alert").textContent).toBe("Must be greater than zero");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Print" }).disabled).toBe(true);
    type("Width", "6");
    expect(screen.getByRole("region", { name: "Layout drawing" })).toBeTruthy();
  });

  it("switches and keeps the theme", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Light mode" }));
    expect(container.firstElementChild?.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("marks the drawing with the dimensions, the running distances or nothing", () => {
    const { container } = render(<App />);
    const drawing = (): Element | null => container.querySelector(".layout-svg");
    expect(drawing()?.querySelector(".dimensions")).not.toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Distances from the top edge" }));
    expect(drawing()?.querySelector(".dimensions")).toBeNull();
    expect(drawing()?.querySelector(".distances")).not.toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "None" }));
    expect(drawing()?.querySelectorAll("text")).toHaveLength(0);
    const printed = container.querySelector(".print-template");
    expect(printed?.querySelector(".distances, .dimensions")).toBeNull();
  });

  it("names the printed page after the design, and puts the title back after", () => {
    document.title = "Dovetail Designer";
    const { unmount } = render(<App />);
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.title).toBe("through-even-6in-layout");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("Dovetail Designer");
    unmount();
  });

  it("reports an opened file for a while", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<App />);
    const file = new File([serializeDocument(newDesign(100, "mm"))], "box.json");
    fireEvent.change(screen.getByLabelText("Open JSON"), { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("Opened box.json.");
    });
    expect(screen.getByRole("status").className).toBe("status level-ok");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value).toBe("100 mm");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("reports a file it can't open in red", async () => {
    render(<App />);
    const file = new File(["{}"], "bad.json");
    fireEvent.change(screen.getByLabelText("Open JSON"), { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByRole("status").className).toBe("status level-err");
    });
  });

  it("replaces the design when the wizard finishes", () => {
    window.localStorage.setItem(DESIGN_STORAGE_KEY, serializeDocument(START));
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "New design" }));
    const wizard = within(screen.getByRole("dialog"));
    fireEvent.click(wizard.getByRole("radio", { name: /Millimeters/ }));
    for (let step = 0; step < 13; step += 1) {
      fireEvent.click(wizard.getByRole("button", { name: "Next" }));
    }
    fireEvent.click(wizard.getByRole("button", { name: "Use this layout" }));
    expect(screen.getByRole("status").textContent).toBe("New design ready.");
    expect(screen.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "true",
    );
  });
});
