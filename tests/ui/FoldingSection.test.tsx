import type { JSX } from "react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { FoldingSection } from "../../src/ui/FoldingSection";

function section(failing: boolean): JSX.Element {
  return (
    <FoldingSection title="Size" failing={failing}>
      <label>
        Width
        <input type="text" />
      </label>
    </FoldingSection>
  );
}

function toggle(): HTMLElement {
  return screen.getByRole("button", { name: "Size" });
}

function body(): HTMLElement | null {
  return document.getElementById(toggle().getAttribute("aria-controls") ?? "");
}

describe("FoldingSection", () => {
  it("starts expanded, a region named by its heading", () => {
    render(section(false));
    expect(screen.getByRole("region", { name: "Size" }).className).toBe("dtaw-panel section");
    expect(screen.getByRole("heading", { name: "Size" }).contains(toggle())).toBe(true);
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(body()?.hidden).toBe(false);
    expect(body()?.contains(screen.getByRole("textbox", { name: "Width" }))).toBe(true);
    screen.getByRole("textbox", { name: "Width" });
  });

  it("collapses and expands from its heading, hiding the fields", () => {
    render(section(false));
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(body()?.hidden).toBe(true);
    expect(screen.queryByRole("textbox", { name: "Width" })).toBeNull();
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    screen.getByRole("textbox", { name: "Width" });
  });

  it("opens when a field inside starts failing, and can close again", () => {
    const { rerender } = render(section(false));
    fireEvent.click(toggle());
    rerender(section(true));
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle());
    rerender(section(true));
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    rerender(section(false));
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
  });
});

describe("FoldingSection tools", () => {
  function tooled(): JSX.Element {
    return (
      <FoldingSection
        title="3D view"
        className="view3d"
        tools={<button type="button">Reset view</button>}
      >
        <canvas aria-label="The corner" />
      </FoldingSection>
    );
  }

  it("sets its tools in a row beside the heading, ahead of the rest", () => {
    render(tooled());
    const region = screen.getByRole("region", { name: "3D view" });
    expect(region.className).toBe("dtaw-panel section with-tools view3d");
    const reset = screen.getByRole("button", { name: "Reset view" });
    const row = reset.parentElement;
    expect(row?.className).toBe("actions");
    expect(row?.parentElement?.firstElementChild).toBe(row);
    expect(row?.nextElementSibling).toBe(screen.getByLabelText("The corner"));
  });

  it("folds its tools away with the rest, keeping them for when it unfolds", () => {
    render(tooled());
    const heading = screen.getByRole("button", { name: "3D view" });
    const canvas = screen.getByLabelText("The corner");
    fireEvent.click(heading);
    expect(screen.queryByRole("button", { name: "Reset view" })).toBeNull();
    fireEvent.click(heading);
    screen.getByRole("button", { name: "Reset view" });
    expect(screen.getByLabelText("The corner")).toBe(canvas);
  });
});

describe("FoldingSection label", () => {
  it("names its region by its label, keeping its title as the heading", () => {
    render(
      <FoldingSection title="Layout" label="Layout drawing">
        <button type="button">Print</button>
      </FoldingSection>,
    );
    const region = screen.getByRole("region", { name: "Layout drawing" });
    expect(region.hasAttribute("aria-labelledby")).toBe(false);
    expect(region.contains(screen.getByRole("heading", { name: "Layout" }))).toBe(true);
  });
});

describe("FoldingSection notice", () => {
  it("keeps its notice under the heading, folded or not", () => {
    render(
      <FoldingSection title="3D view" notice={<p role="alert">Pins leave no room</p>}>
        <canvas aria-label="The corner" />
      </FoldingSection>,
    );
    const alert = screen.getByRole("alert");
    expect(alert.previousElementSibling).toBe(screen.getByRole("heading", { name: "3D view" }));
    fireEvent.click(screen.getByRole("button", { name: "3D view" }));
    expect(screen.getByRole("alert")).toBe(alert);
    expect(alert.closest("[hidden]")).toBeNull();
  });
});
