import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { layoutFigure } from "../../../src/core/drawing/layoutFigure";
import type { Marking } from "../../../src/core/drawing/marks";
import { MARKINGS } from "../../../src/core/drawing/marks";
import { evaluate } from "../../../src/core/evaluate";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { printFigure } from "../../../src/core/print/printFigure";
import { SLIDERS } from "../../../src/ui/controls/sliders";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const { area: AREA, leastText: LEAST } = CONFIG.print;

const { width: WIDTH, thickness: THICKNESS, proud: PROUD, tails: TAILS } = SLIDERS;

const WIDTHS = [WIDTH.in.min, 2, 3, 4, 6, 8, 12, 24, WIDTH.in.max];

const THICKNESSES = [THICKNESS.in.min, 0.75, THICKNESS.in.max];

const PROUDS = [PROUD.in.min, PROUD.in.max];

const LAYOUTS: ReadonlyArray<Layout> = [
  { type: "even" },
  { type: "even", tails: TAILS.max },
  { type: "graduated", ratio: 1.1 },
  { type: "random" },
  { type: "even", tails: TAILS.min, pinWidth: inches(0.6) },
];

function joints(width: number, thickness: number): ReadonlyArray<Joint> {
  const miter = inches(Math.min(thickness, width / 5));
  return [
    { type: "through" },
    { type: "half_blind", lap: inches(thickness / 4) },
    { type: "mitered", top: miter, bottom: miter },
    { type: "mitered", top: miter, bottom: miter, miterStyle: "half_tail" },
    { type: "mitered_half_blind" },
    { type: "mitered_half_blind", top: miter, bottom: miter },
    secretJoint(thickness / 3),
  ];
}

function designs(width: number, thickness: number): ReadonlyArray<Design> {
  return joints(width, thickness).flatMap((joint) =>
    (joint.type === "secret_mitered"
      ? LAYOUTS.filter(({ type }) => type === "even")
      : LAYOUTS
    ).flatMap((layout) =>
      PROUDS.map((proud) =>
        makeDesign({
          joint,
          layout,
          width,
          proud,
          tailThickness: thickness,
          pinThickness: thickness,
        }),
      ),
    ),
  );
}

function thick(width: number, joint: Joint, layout: Layout = { type: "even" }, proud = 0): Design {
  return makeDesign({ joint, layout, width, proud, tailThickness: 2, pinThickness: 2 });
}

describe("printFigure", () => {
  it("prints the screen's own figure when it fits at full size or its text stays readable", () => {
    for (const [width, marking] of [
      [4, "dimensions"],
      [12, "dimensions"],
      [12, "ruler"],
    ] as const) {
      const fitted = fittedOf(makeDesign({ width }));
      const { figure, scale } = printFigure(fitted, marking);
      expect(figure).toEqual(layoutFigure(fitted, marking));
      expect(scale === 1).toBe(width === 4);
    }
  });

  it("enlarges the text only as far as a shrunk drawing needs", () => {
    const both = inches(1.5);
    const miters: Joint = { type: "mitered", top: both, bottom: both };
    const cases: ReadonlyArray<readonly [Design, Marking]> = [
      [thick(8, miters, { type: "graduated", ratio: 1.1 }, 0.25), "ruler"],
      [thick(6, { type: "mitered_half_blind" }, { type: "random" }), "ruler"],
      [thick(4, secretJoint(0.5)), "ruler"],
      [thick(4, secretJoint(0.5)), "dimensions"],
      [thick(3, secretJoint(0.5)), "ruler"],
    ];
    for (const [design, marking] of cases) {
      const fitted = fittedOf(design);
      const { figure, scale } = printFigure(fitted, marking);
      expect(figure.fontSize).toBeGreaterThan(fitted.dimensions.fontSize);
      expect(figure.fontSize * scale).toBeGreaterThanOrEqual(LEAST);
      expect(figure.fontSize * scale).toBeLessThan(LEAST * CONFIG.print.textRoom);
      expect(figure.marking).toBe(marking);
    }
  });

  it("prints more text than one page can hold readably as the screen draws it", () => {
    const layout: Layout = { type: "even", tails: 60, pinWidth: inches(0.25) };
    const fitted = fittedOf(makeDesign({ width: 36, layout }));
    const { figure, scale } = printFigure(fitted, "distances");
    expect(figure.fontSize * scale).toBeLessThan(LEAST);
    expect(figure).toEqual(layoutFigure(fitted, "distances"));
  });

  it.each(THICKNESSES.flatMap((thickness) => WIDTHS.map((width) => ({ width, thickness }))))(
    "fits one page with readable text on $width inch boards $thickness inches thick",
    ({ width, thickness }) => {
      const fits = designs(width, thickness).flatMap((design) => {
        const evaluation = evaluate(design);
        return evaluation.kind === "fitted" ? [evaluation] : [];
      });
      expect(fits.length).toBeGreaterThan(0);
      for (const fitted of fits) {
        for (const marking of MARKINGS) {
          const { figure, orientation, scale } = printFigure(fitted, marking);
          const name = `${fitted.summary.lines.join(". ")}, ${marking}`;
          const { box, fontSize } = figure;
          expect(box.width * scale, name).toBeLessThanOrEqual(AREA[orientation].width + 1e-9);
          expect(box.height * scale, name).toBeLessThanOrEqual(AREA[orientation].height + 1e-9);
          if (scale < 1) {
            expect(fontSize * scale, name).toBeGreaterThanOrEqual(LEAST);
          }
        }
      }
    },
  );
});
