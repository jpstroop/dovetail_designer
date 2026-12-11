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
    <ControlSection title="Size" failing={failing}>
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
  return document.getElementById(toggle().getAttribute("aria-controls") ?? "");
}

describe("ControlSection", () => {
  it("starts expanded, a region named by its heading", () => {
    render(section(false));
    screen.getByRole("region", { name: "Size" });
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
