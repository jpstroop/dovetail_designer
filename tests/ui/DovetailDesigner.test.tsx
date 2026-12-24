import { fireEvent } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import { messageLine } from "dtaw-common/testing";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { newDesign } from "../../src/core/design/design";
import { START } from "../../src/ui/state/designer";
import { inches } from "../support/makeDesign";
import { header } from "../support/app";
import { keep } from "../support/app";
import { renderApp } from "../support/app";
import { startDialog } from "../support/app";
import { type } from "../support/app";
import { width } from "../support/app";

describe("DovetailDesigner", () => {
  it("shows every view of the starting design inside the scoped root", async () => {
    const { container } = await renderApp();
    screen.getByRole("heading", { name: "Dovetail Designer" });
    const root = container.firstElementChild;
    expect(root?.className).toBe("dovetail-designer");
    expect(root?.hasAttribute("data-theme")).toBe(false);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    screen.getByRole("complementary", { name: "Controls" });
    screen.getByRole("region", { name: "3D view" });
    screen.getByRole("region", { name: "Layout drawing" });
    screen.getByRole("table", { name: "Pins and tails" });
    screen.getByRole("region", { name: "Printable layout", hidden: true });
  });

  it("puts the views first and the controls after them", async () => {
    await renderApp();
    const table = screen.getByRole("region", { name: "Pins and tails" });
    const controls = screen.getByRole("complementary", { name: "Controls" });
    expect(table.nextElementSibling).toBe(controls);
  });

  it("offers a new design or a file when nothing opens, and keeps the sample on close", async () => {
    await renderApp();
    expect(screen.getByRole("dialog", { name: "Start a design" })).toBe(startDialog());
    expect(startDialog().open).toBe(true);
    expect(document.activeElement?.textContent).toBe("New design");
    fireEvent.click(within(startDialog()).getByRole("button", { name: "Close" }));
    expect(startDialog().open).toBe(false);
    expect(width()).toBe('6"');
    header().getByRole("button", { name: "Rename Untitled" });
  });

  it("dims the last good views while the design doesn't work, showing its problem over them", async () => {
    await renderApp();
    type("Width", "1/4");
    expect(screen.getByRole("main").firstElementChild?.className).toBe("sections stale");
    const view = screen.getByRole("region", { name: "3D view" });
    expect(within(view).getByRole("alert").textContent).toMatch(/^Pins add up to/);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    type("Width", "0");
    expect(within(view).queryByRole("alert")).toBeNull();
    screen.getByRole("region", { name: "Layout drawing" });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Print" }).disabled).toBe(true);
  });

  it("shows nothing until a saved design that doesn't work is fixed", async () => {
    await keep(newDesign(inches(0.25), "in"));
    await renderApp();
    screen.getByText("Nothing to show until the design works.");
    expect(screen.getByRole("alert").textContent).toMatch(/^Pins add up to/);
    type("Width", "0");
    expect(screen.getByRole("alert").textContent).toBe("Must be greater than zero");
    expect(screen.queryByRole("button", { name: "Print" })).toBeNull();
    type("Width", "6");
    screen.getByRole("region", { name: "Layout drawing" });
  });

  it("opens a saved design with too many tails, saying why it doesn't work", async () => {
    await keep({ ...START, layout: { type: "even", tails: 4294967296 } });
    await renderApp();
    screen.getByText("Nothing to show until the design works.");
    expect(screen.getByRole("alert").textContent).toBe("Must be at most 1000");
  });

  it("switches and keeps the site's theme", async () => {
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Light mode" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.getItem("dtaw-theme")).toBe("light");
  });

  it("follows the theme the site saved", async () => {
    window.localStorage.setItem("dtaw-theme", "light");
    await renderApp();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    screen.getByRole("button", { name: "Dark mode" });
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

  it("names the printed page after the design as it stands, and puts the title back after", async () => {
    document.title = "Dovetail Designer";
    await renderApp();
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.title).toBe("through-even-6in-layout");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("Dovetail Designer");
    type("Width", "8");
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.title).toBe("through-even-8in-layout");
    window.dispatchEvent(new Event("afterprint"));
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
    expect(messageLine().className).toBe("dtaw-message dtaw-level-err");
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

  it("starts in the dark theme, unable to save, when the browser blocks storage", async () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
    try {
      await renderApp();
      expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
      header().getByText(
        /^This browser blocks storage for this site, so your designs can’t be saved\.$/,
      );
    } finally {
      if (original !== undefined) {
        Object.defineProperty(window, "localStorage", original);
      }
    }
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
