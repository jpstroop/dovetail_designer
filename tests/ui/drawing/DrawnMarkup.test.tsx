import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { markup } from "../../../src/core/drawing/markup";
import { DrawnMarkup } from "../../../src/ui/drawing/DrawnMarkup";
import { markupNodes } from "../../support/markupNodes";
import { sameElements } from "../../support/markupNodes";

describe("DrawnMarkup", () => {
  it("draws the elements with their attributes and text as written", () => {
    const items = [
      markup(
        "svg",
        { class: "calibration", viewBox: "0 0 2 1", role: "img", "aria-label": "Bar" },
        [
          markup("g", { class: "marks", "stroke-width": 0.5, "fill-opacity": 0.2 }, [
            markup("text", { "text-anchor": "middle", "font-size": 2, dy: "0.35em" }, ["1″"]),
            markup("path", { d: "M 0,0 L 1,1", "stroke-dasharray": "1 0.6" }),
          ]),
        ],
      ),
    ];
    const { container } = render(<DrawnMarkup markup={items} />);
    const svg = screen.getByRole("img", { name: "Bar" });
    expect(svg.querySelector("text")?.getAttribute("text-anchor")).toBe("middle");
    expect(sameElements([...container.children], markupNodes(items))).toBe(true);
  });
});
