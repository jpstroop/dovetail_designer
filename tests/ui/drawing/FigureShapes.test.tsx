import { render } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { FigureShapes } from "../../../src/ui/drawing/FigureShapes";
import { figureLabel } from "../../../src/ui/drawing/FigureShapes";
import { listed } from "../../../src/ui/drawing/FigureShapes";
import { viewBoxOf } from "../../../src/ui/drawing/FigureShapes";
import { layoutFigure } from "../../../src/ui/drawing/layoutFigure";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

const fitted = fittedOf(makeDesign());

describe("FigureShapes", () => {
  it("draws the faces in their woods' colors, and the marks shown", () => {
    const figure = layoutFigure(fitted.view, fitted.dimensions, "dimensions");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    expect(container.querySelector(".tail-board")?.getAttribute("fill")).toBe(figure.tailColor);
    expect(container.querySelectorAll(".pin-board path")).toHaveLength(figure.pins.length);
    expect(container.querySelectorAll(".dimensions .mark-arrow")).toHaveLength(
      figure.marks.arrows.length,
    );
    expect(container.querySelectorAll(".dimensions text")).toHaveLength(figure.marks.labels.length);
    expect(container.querySelector(".dimensions text")?.getAttribute("transform")).toMatch(
      /^translate\(.+\) rotate\(.+\)$/,
    );
  });

  it("groups the running distances by their marking", () => {
    const figure = layoutFigure(fitted.view, fitted.dimensions, "distances");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    expect(container.querySelectorAll(".distances .mark-line")).toHaveLength(
      figure.marks.lines.length,
    );
    expect(container.querySelector(".dimensions")).toBeNull();
  });

  it("draws the pin board unfilled with its dots and the lap's label", () => {
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const figure = layoutFigure(lapped.view, lapped.dimensions, "none");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    expect(container.querySelector(".pin-area path")?.getAttribute("fill")).toBe("none");
    expect(container.querySelector(".pin-area .stipple")?.getAttribute("d")).toBe(figure.dots);
    expect(container.querySelector(".lap-labels text")?.textContent).toBe("Lap");
  });

  it("leaves out the marks for none", () => {
    const figure = layoutFigure(fitted.view, fitted.dimensions, "none");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    expect([...container.querySelectorAll("g")].map((g) => g.getAttribute("class"))).toEqual([
      "tail-board",
      "pin-board",
      "pin-area",
      "view-titles",
    ]);
    const { x, y, width, height } = figure.box;
    expect(viewBoxOf(figure.box)).toBe(`${x} ${y} ${width} ${height}`);
  });
});

describe("FigureShapes with several views", () => {
  it("hatches the sloped faces over a lighter fill and titles every view", () => {
    const halfBlind = fittedOf(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const figure = layoutFigure(halfBlind.view, halfBlind.dimensions, "none");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    expect(container.querySelectorAll(".sloped path:not(.hatching)")).toHaveLength(
      figure.hatched.length,
    );
    expect(container.querySelector(".hatching")?.getAttribute("d")).toBe(figure.hatching);
    expect([...container.querySelectorAll(".view-titles text")].map((t) => t.textContent)).toEqual(
      figure.titles.map(({ text }) => text),
    );
  });
});

describe("listed", () => {
  it("joins items in prose, with or without a serial comma", () => {
    expect(listed(["a"], true)).toBe("a");
    expect(listed(["a", "b"], false)).toBe("a and b");
    expect(listed(["a", "b", "c"], true)).toBe("a, b, and c");
  });
});

describe("figureLabel", () => {
  it("names the views shown, the main one first", () => {
    expect(figureLabel(layoutFigure(fitted.view, fitted.dimensions, "none"))).toBe(
      "Layout of the tail board’s outside face",
    );
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    expect(figureLabel(layoutFigure(lapped.view, lapped.dimensions, "none"))).toBe(
      "Layout of the tail board’s outside face and both ends",
    );
    const secret = fittedOf(makeDesign({ joint: secretJoint() }));
    expect(figureLabel(layoutFigure(secret.view, secret.dimensions, "none"))).toBe(
      "Layout of the tail board’s inside face, both ends and the rebated ends",
    );
  });

  it("dashes the hidden edges over a white line, so they show on any wood", () => {
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const figure = layoutFigure(lapped.view, lapped.dimensions, "none");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    const lines = [...container.querySelectorAll(".hidden-lines path")];
    expect(lines.map((line) => line.getAttribute("class"))).toEqual([
      "hidden-backing",
      "hidden-dashes",
    ]);
    expect(lines[1]?.getAttribute("stroke-dasharray")).not.toBeNull();
    expect(lines[1]?.getAttribute("d")).toBe(figure.hiddenLines);
  });
});
