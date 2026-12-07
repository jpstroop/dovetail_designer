import { render } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { FigureShapes } from "../../../src/ui/drawing/FigureShapes";
import { figureLabel } from "../../../src/ui/drawing/FigureShapes";
import { viewBoxOf } from "../../../src/ui/drawing/FigureShapes";
import { layoutFigure } from "../../../src/ui/drawing/layoutFigure";
import { makeDesign } from "../../makeDesign";
import { secretJoint } from "../../makeDesign";
import { fittedOf } from "../fitted";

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

  it("leaves out the marks for none", () => {
    const figure = layoutFigure(fitted.view, fitted.dimensions, "none");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    expect(container.querySelectorAll("g")).toHaveLength(2);
    const { x, y, width, height } = figure.box;
    expect(viewBoxOf(figure.box)).toBe(`${x} ${y} ${width} ${height}`);
  });
});

describe("figureLabel", () => {
  it("names the face shown, or the joint inside the laps", () => {
    expect(figureLabel(layoutFigure(fitted.view, fitted.dimensions, "none"))).toBe(
      "Layout of the tail board’s outside face",
    );
    const secret = fittedOf(makeDesign({ joint: secretJoint() }));
    expect(figureLabel(layoutFigure(secret.view, secret.dimensions, "none"))).toBe(
      "Layout of the joint inside the laps",
    );
  });
});
