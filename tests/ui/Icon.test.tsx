import { render } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { Icon } from "../../src/ui/Icon";

describe("Icon", () => {
  it("draws its shapes on a square grid at a square size, hidden from assistive technology", () => {
    const { container } = render(
      <Icon className="icon" box={16} size={14}>
        <circle cx="8" cy="8" r="3" />
      </Icon>,
    );
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toBe("icon");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg?.getAttribute("width")).toBe("14");
    expect(svg?.getAttribute("height")).toBe("14");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.querySelector("circle")).not.toBeNull();
  });
});
