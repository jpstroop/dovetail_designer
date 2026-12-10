import type { JSX } from "react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { ControlSection } from "../../../src/ui/controls/ControlSection";

function section(failing: boolean): JSX.Element {
  return (
    <ControlSection id="size" title="Size" failing={failing}>
      <label>
        Width
        <input type="text" />
      </label>
    </ControlSection>
  );
}

function toggle(): HTMLElement {
  return screen.getByRole("button", { name: "Size" });
}

function body(): HTMLElement | null {
  return document.getElementById("size-body");
}

describe("ControlSection", () => {
  it("starts expanded, a region named by its heading", () => {
    render(section(false));
    expect(screen.getByRole("region", { name: "Size" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Size" }).contains(toggle())).toBe(true);
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(toggle().getAttribute("aria-controls")).toBe("size-body");
    expect(body()?.hidden).toBe(false);
    expect(screen.getByRole("textbox", { name: "Width" })).toBeTruthy();
  });

  it("collapses and expands from its heading, hiding the fields", () => {
    render(section(false));
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(body()?.hidden).toBe(true);
    expect(screen.queryByRole("textbox", { name: "Width" })).toBeNull();
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("textbox", { name: "Width" })).toBeTruthy();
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
