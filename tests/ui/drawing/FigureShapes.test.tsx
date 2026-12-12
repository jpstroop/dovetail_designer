import { render } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { figureMarkup } from "../../../src/core/drawing/figureMarkup";
import { FigureShapes } from "../../../src/ui/drawing/FigureShapes";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";
import { markupNodes } from "../../support/markupNodes";
import { sameElements } from "../../support/markupNodes";

const fitted = fittedOf(makeDesign());

describe("FigureShapes", () => {
  it("draws the faces in their woods' colors, and the marks shown", () => {
    const figure = layoutFigure(fitted, "dimensions");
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
    const figure = layoutFigure(fitted, "distances");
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

  it("groups the ruler by its marking", () => {
    const figure = layoutFigure(fitted, "ruler");
    const { container } = render(
      <svg>
        <FigureShapes figure={figure} />
      </svg>,
    );
    expect(container.querySelectorAll(".ruler .mark-line")).toHaveLength(figure.marks.lines.length);
    expect(container.querySelectorAll(".ruler text")).toHaveLength(figure.marks.labels.length);
    expect(
      [...container.querySelectorAll(".ruler .on-wood")].map((text) => text.textContent),
    ).toEqual(fitted.ruler.labels.map(({ text }) => text));
  });

  it("draws the ruler's notes beside its dimensions without the halo", () => {
    const crowded = fittedOf(
      makeDesign({ width: 2, layout: { type: "even", tails: 5, pinWidth: inches(0.25) } }),
    );
    const { container } = render(
      <svg>
        <FigureShapes figure={layoutFigure(crowded, "ruler")} />
      </svg>,
    );
    const haloed = [...container.querySelectorAll(".ruler .on-wood")].map(
      (text) => text.textContent,
    );
    expect(haloed).toEqual(crowded.ruler.labels.map(({ text }) => text));
    expect(crowded.ruler.beside.length).toBeGreaterThan(0);
    for (const { text } of crowded.ruler.beside) {
      expect(haloed).not.toContain(text);
    }
  });

  it("draws the pin board unfilled with its dots and the lap's label", () => {
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const figure = layoutFigure(lapped, "none");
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
    const figure = layoutFigure(fitted, "none");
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
  });
});

describe("FigureShapes as the core draws it", () => {
  it("draws exactly the core's markup, so a layout drawn elsewhere matches", () => {
    for (const joint of [undefined, { type: "mitered_half_blind" } as const]) {
      const shown = fittedOf(makeDesign({ joint }));
      const figure = layoutFigure(shown, "dimensions");
      const { container } = render(
        <svg>
          <FigureShapes figure={figure} />
        </svg>,
      );
      const drawn = [...(container.querySelector("svg")?.children ?? [])];
      expect(sameElements(drawn, markupNodes(figureMarkup(figure)))).toBe(true);
    }
  });
});

describe("FigureShapes with several views", () => {
  it("hatches the sloped faces over a lighter fill and titles every view", () => {
    const halfBlind = fittedOf(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const figure = layoutFigure(halfBlind, "none");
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

describe("FigureShapes hidden edges", () => {
  it("dashes the hidden edges over a white line, so they show on any wood", () => {
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const figure = layoutFigure(lapped, "none");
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
