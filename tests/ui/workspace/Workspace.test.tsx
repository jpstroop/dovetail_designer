import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { parseDocument } from "../../../src/core/document/readDocument";
import { START } from "../../../src/ui/state/designer";
import { UI } from "../../../src/ui/uiConfig";
import { Workspace } from "../../../src/ui/workspace/Workspace";
import { inches } from "../../support/makeDesign";
import { mediaQuery } from "../../support/mediaQuery";

describe("Workspace", () => {
  it("shows the views of a design that works beside its controls", () => {
    render(
      <Workspace
        design={START}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    expect(screen.getByRole("main").className).toBe("views");
    screen.getByRole("region", { name: "3D view" });
    screen.getByRole("region", { name: "Layout drawing" });
    screen.getByRole("region", { name: "Pins and tails" });
    screen.getByRole("complementary", { name: "Controls" });
  });

  it("shows only the problem of a design that has never worked", () => {
    render(
      <Workspace
        design={newDesign(inches(0.25), "in")}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    expect(screen.getByRole("main").className).toBe("views stale");
    screen.getByText("Nothing to show until the design works.");
    expect(screen.getByRole("alert").textContent).toMatch(/^Pins add up to/);
  });

  it.each([
    [{ proud: "1/16" }, "Nothing stands proud on a half-blind joint; use 0"],
    [
      { chamfer: "1/32" },
      "Nothing stands proud on a half-blind joint, so there is nothing to chamfer",
    ],
  ])("says why a half-blind design file with %o isn't drawn", (sizes, message) => {
    const file = {
      format: "dovetail-design",
      version: 1,
      width: "6",
      joint: { type: "half_blind", lap: "1/4" },
      ...sizes,
    };
    render(
      <Workspace
        design={parseDocument(JSON.stringify(file))}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    screen.getByText("Nothing to show until the design works.");
    expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([message]);
  });

  it("passes changes to the design and the marking on", () => {
    const onChange = vi.fn();
    const onMarking = vi.fn();
    render(
      <Workspace
        design={START}
        shown={0}
        marking="dimensions"
        onChange={onChange}
        onMarking={onMarking}
      />,
    );
    const drawing = screen.getByRole("region", { name: "Layout drawing" });
    fireEvent.click(within(drawing).getByRole("radio", { name: "None" }));
    expect(onMarking).toHaveBeenCalledWith("none");
    const width = screen.getByRole("textbox", { name: "Width" });
    fireEvent.change(width, { target: { value: "8" } });
    fireEvent.blur(width);
    expect(onChange).toHaveBeenCalled();
  });

  it("keeps the printed layout while the layout on screen is folded", () => {
    render(
      <Workspace
        design={START}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    const drawing = screen.getByRole("region", { name: "Layout drawing" });
    fireEvent.click(within(drawing).getByRole("button", { name: "Layout" }));
    expect(within(drawing).queryByRole("img")).toBeNull();
    const printed = screen.getByRole("region", { name: "Printable layout" });
    expect(within(printed).getAllByRole("img").length).toBeGreaterThan(0);
  });
});

describe("Workspace sections", () => {
  function sections(): ReadonlyArray<HTMLElement> {
    render(
      <Workspace
        design={START}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    return screen
      .getAllByRole("heading", { level: 2 })
      .flatMap((heading) => within(heading).getAllByRole("button"));
  }

  function open(toggle: HTMLElement): boolean {
    const body = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
    expect(body?.hidden).toBe(toggle.getAttribute("aria-expanded") === "false");
    return toggle.getAttribute("aria-expanded") === "true";
  }

  it("folds and unfolds every section from its heading", () => {
    const toggles = sections();
    expect(toggles.map((toggle) => toggle.textContent)).toEqual(
      expect.arrayContaining(["3D view", "Layout", "Pins and tails", "Joint", "Size", "Boards"]),
    );
    for (const toggle of toggles) {
      fireEvent.click(toggle);
      expect(open(toggle)).toBe(false);
      fireEvent.click(toggle);
      expect(open(toggle)).toBe(true);
    }
  });

  it("starts every section open on a wide screen", () => {
    expect(sections().filter((toggle) => !open(toggle))).toEqual([]);
  });

  it("starts every section open on a phone but the layout drawing", () => {
    mediaQuery(UI.phone, true);
    const folded = sections().filter((toggle) => !open(toggle));
    const drawing = within(screen.getByRole("region", { name: "Layout drawing" }));
    expect(folded).toEqual([drawing.getByRole("button", { name: "Layout" })]);
  });
});
