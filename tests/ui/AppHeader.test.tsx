import { act } from "@testing-library/react";
import { cleanup } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import type { JSX } from "react";
import { PHONE_SCREEN } from "dtaw-common";
import { useDesignStorage } from "dtaw-common";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { AppHeader } from "../../src/ui/AppHeader";
import { DESIGN_APP } from "../../src/ui/designs/designApp";
import { mediaQuery } from "../support/mediaQuery";

afterEach(async () => {
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 0));
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

function Header({ onNew }: { readonly onNew: () => void }): JSX.Element {
  const storage = useDesignStorage({
    app: DESIGN_APP,
    document: DESIGN_APP.defaults,
    setDocument: vi.fn(),
  });
  return <AppHeader storage={storage} onNew={onNew} />;
}

describe("AppHeader", () => {
  it("titles the designer and names the open design once storage is ready", async () => {
    render(<Header onNew={vi.fn()} />);
    screen.getByRole("heading", { name: "Dovetail Designer" });
    expect(document.querySelector(".dtaw-header-title [role=status]")).toBeNull();
    expect(await screen.findByRole("status")).not.toBeNull();
    expect(document.querySelector(".dtaw-header-title [role=status]")).not.toBeNull();
  });

  it("starts a new design, offers help and switches the site's theme", async () => {
    const onNew = vi.fn();
    render(<Header onNew={onNew} />);
    await screen.findByRole("status");
    fireEvent.click(screen.getByRole("button", { name: "New" }));
    await waitFor(() => {
      expect(onNew).toHaveBeenCalledOnce();
    });
    screen.getByRole("button", { name: "Help" });
    fireEvent.click(screen.getByRole("button", { name: "Light mode" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    screen.getByRole("button", { name: "Dark mode" });
  });

  it("leaves the wide header as it was on screens wider than a phone's", async () => {
    render(<Header onNew={vi.fn()} />);
    await screen.findByRole("status");
    const actions = document.querySelector(".dtaw-header-actions");
    expect(actions?.querySelector(".dtaw-toolbar-phone")).toBeNull();
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
    expect(
      Array.from(actions?.querySelectorAll(":scope > button") ?? [], (el) => el.textContent),
    ).toEqual(["Help", ""]);
  });
});

describe("AppHeader on a phone", () => {
  function row(): HTMLElement {
    const found = document.querySelector<HTMLElement>(".dtaw-toolbar-row");
    if (found === null) throw new Error("No toolbar row");
    return found;
  }

  function openMenu(): HTMLElement {
    fireEvent.click(within(row()).getByRole("button", { name: "Menu" }));
    return screen.getByRole("dialog", { name: "Menu" });
  }

  it("puts the design's name, Save and Menu in one row, with nothing shown twice", async () => {
    mediaQuery(PHONE_SCREEN, true);
    render(<Header onNew={vi.fn()} />);
    await waitFor(() => {
      expect(
        within(row())
          .getAllByRole("button")
          .map((el) => el.textContent),
      ).toEqual(["Untitled", "Save", "Menu"]);
    });
    expect(document.querySelector(".dtaw-header-title")?.children).toHaveLength(1);
    expect(screen.getAllByRole("button").map((el) => el.textContent)).toEqual([
      "Untitled",
      "Save",
      "Menu",
    ]);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renames the design from its name in the row", async () => {
    mediaQuery(PHONE_SCREEN, true);
    render(<Header onNew={vi.fn()} />);
    fireEvent.click(await within(row()).findByRole("button", { name: "Rename Untitled" }));
    const field = within(row()).getByRole("textbox", { name: "Design name" });
    fireEvent.change(field, { target: { value: "Drawer" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await within(row()).findByRole("button", { name: "Rename Drawer" });
  });

  it("offers Help and the theme switch in the menu, and Escape in Help leaves the menu open", async () => {
    mediaQuery(PHONE_SCREEN, true);
    const onNew = vi.fn();
    render(<Header onNew={onNew} />);
    await within(row()).findByRole("button", { name: "Rename Untitled" });
    const menu = openMenu();
    fireEvent.click(within(menu).getByRole("button", { name: "Light mode" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    fireEvent.click(within(menu).getByRole("button", { name: "Help" }));
    const help = screen.getByRole<HTMLDialogElement>("dialog", { name: "Help" });
    expect(help.open).toBe(true);
    fireEvent(help, new Event("cancel", { cancelable: true }));
    expect(screen.getByRole("dialog", { name: "Menu" })).toBe(menu);
    fireEvent.click(within(menu).getByRole("button", { name: "New" }));
    await waitFor(() => {
      expect(onNew).toHaveBeenCalledOnce();
    });
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull();
  });

  it("follows the screen between a phone's and a wider one", async () => {
    const phone = mediaQuery(PHONE_SCREEN, false);
    render(<Header onNew={vi.fn()} />);
    await screen.findByRole("status");
    act(() => {
      phone.change(true);
    });
    within(row()).getByRole("button", { name: "Menu" });
    expect(screen.queryByRole("button", { name: "Help" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    act(() => {
      phone.change(false);
    });
    screen.getByRole("status");
    screen.getByRole("button", { name: "Help" });
    expect(document.querySelector(".dtaw-toolbar-row")).toBeNull();
  });
});
