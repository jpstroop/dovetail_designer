import type { JSX } from "react";
import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { PHONE_SCREEN } from "dtaw-common";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { parseDocument } from "../../../src/core/document/readDocument";
import { START } from "../../../src/ui/state/designer";
import type { SceneFactory } from "../../../src/ui/view3d/cornerScene";
import { SceneFactoryContext } from "../../../src/ui/view3d/sceneFactory";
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
    expect(screen.getByRole("main").firstElementChild?.className).toBe("sections");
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
    expect(screen.getByRole("main").firstElementChild?.className).toBe("sections stale");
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
    fireEvent.click(within(drawing).getByRole("button", { name: "Layout drawing" }));
    expect(within(drawing).queryByRole("img")).toBeNull();
    const printed = screen.getByRole("region", { name: "Printable layout" });
    expect(within(printed).getAllByRole("img").length).toBeGreaterThan(0);
  });
});

const WIDE_ORDER = [
  "3D view",
  "Layout drawing",
  "Pins and tails",
  "Joint",
  "Size",
  "Boards",
  "Layout",
];

const PHONE_ORDER = [
  "3D view",
  "Joint",
  "Size",
  "Boards",
  "Layout",
  "Layout drawing",
  "Pins and tails",
];

describe("Workspace sections", () => {
  function show(
    design = START,
    createScene: SceneFactory = () => undefined,
  ): (next: Design) => void {
    const workspace = (shown: Design): JSX.Element => (
      <SceneFactoryContext value={createScene}>
        <Workspace
          design={shown}
          shown={0}
          marking="dimensions"
          onChange={vi.fn()}
          onMarking={vi.fn()}
        />
      </SceneFactoryContext>
    );
    const { rerender } = render(workspace(design));
    return (next) => {
      rerender(workspace(next));
    };
  }

  function toggles(): ReadonlyArray<HTMLElement> {
    return screen
      .getAllByRole("heading", { level: 2 })
      .flatMap((heading) => within(heading).getAllByRole("button"));
  }

  function names(): ReadonlyArray<string | null> {
    return toggles().map((toggle) => toggle.textContent);
  }

  function open(toggle: HTMLElement): boolean {
    const body = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
    expect(body?.hidden).toBe(toggle.getAttribute("aria-expanded") === "false");
    return toggle.getAttribute("aria-expanded") === "true";
  }

  it("folds and unfolds every section from its heading", () => {
    show();
    for (const toggle of toggles()) {
      fireEvent.click(toggle);
      expect(open(toggle)).toBe(false);
      fireEvent.click(toggle);
      expect(open(toggle)).toBe(true);
    }
  });

  it.each([
    ["the views before the controls on a wide screen", false, WIDE_ORDER],
    ["the drawing and the table below the controls on a phone", true, PHONE_ORDER],
  ])("puts %s, all open", (_, phone, order) => {
    mediaQuery(PHONE_SCREEN, phone);
    show();
    expect(names()).toEqual(order);
    expect(toggles().every(open)).toBe(true);
  });

  it("moves the sections as they are when the phone turns", () => {
    const phone = mediaQuery(PHONE_SCREEN, true);
    const createScene = vi.fn<SceneFactory>(() => ({
      show: vi.fn(),
      setApart: vi.fn(),
      setHidden: vi.fn(),
      resetView: vi.fn(),
      dispose: vi.fn(),
    }));
    show(START, createScene);
    const region = (name: string): HTMLElement => screen.getByRole("region", { name });
    const canvas = screen.getByLabelText(/^The corner in 3D/);
    const drawing = within(region("Layout drawing")).getByRole("img");
    const fit = drawing.getAttribute("viewBox");
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    const zoomed = drawing.getAttribute("viewBox");
    expect(zoomed).not.toBe(fit);
    fireEvent.click(screen.getByRole("button", { name: "Take apart" }));
    fireEvent.click(screen.getByRole("button", { name: "Boards" }));
    fireEvent.click(screen.getByRole("button", { name: "Pins and tails" }));
    const width = screen.getByRole<HTMLInputElement>("textbox", { name: "Width" });
    width.focus();
    fireEvent.change(width, { target: { value: "7 1/" } });
    for (const [turned, order] of [
      [false, WIDE_ORDER],
      [true, PHONE_ORDER],
    ] as const) {
      act(() => {
        phone.change(turned);
      });
      expect(names()).toEqual(order);
      expect(screen.getByLabelText(/^The corner in 3D/)).toBe(canvas);
      expect(createScene).toHaveBeenCalledOnce();
      screen.getByRole("button", { name: "Put together" });
      expect(within(region("Layout drawing")).getByRole("img")).toBe(drawing);
      expect(drawing.getAttribute("viewBox")).toBe(zoomed);
      const folded = toggles().filter((toggle) => !open(toggle));
      expect(new Set(folded.map((toggle) => toggle.textContent))).toEqual(
        new Set(["Boards", "Pins and tails"]),
      );
      expect(screen.getByRole("textbox", { name: "Width" })).toBe(width);
      expect(width.value).toBe("7 1/");
      expect(document.activeElement).toBe(width);
    }
  });

  it("keeps the controls as they are when a design starts to work", () => {
    mediaQuery(PHONE_SCREEN, true);
    const change = show(newDesign(inches(0.25), "in"));
    expect(names()).toEqual(["Joint", "Size", "Boards", "Layout"]);
    const boards = screen.getByRole("button", { name: "Boards" });
    fireEvent.click(boards);
    change(START);
    expect(names()).toEqual(PHONE_ORDER);
    expect(screen.getByRole("button", { name: "Boards" })).toBe(boards);
    expect(open(boards)).toBe(false);
  });
});
