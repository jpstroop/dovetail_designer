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
import { endViewOverlaps } from "../../support/endViews";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const { area: AREA, leastText: LEAST } = CONFIG.print;

const { width: WIDTH, thickness: THICKNESS, proud: PROUD, tails: TAILS } = SLIDERS;

const WIDTHS = [WIDTH.in.min, 2, 3, 4, 6, 8, 12, 24, WIDTH.in.max];

const THICKNESSES = [THICKNESS.in.min, 0.75, THICKNESS.in.max];

const PROUDS = [PROUD.in.min, PROUD.in.max];

const MOST_TAILS: Layout = { type: "even", tails: TAILS.max };

const FEWEST_TAILS: Layout = { type: "even", tails: TAILS.min, pinWidth: inches(0.6) };

const LAYOUTS: ReadonlyArray<Layout> = [
  { type: "even" },
  MOST_TAILS,
  { type: "graduated", ratio: 1.1 },
  { type: "random" },
  FEWEST_TAILS,
];

const RULER_DECIDES_FROM = 12;

const EXTREMES_ONLY_FROM = 24;

type JointAt = (width: number, thickness: number) => Joint;

function mitersAt(
  width: number,
  thickness: number,
): { readonly top: number; readonly bottom: number } {
  const both = inches(Math.min(thickness, width / 5));
  return { top: both, bottom: both };
}

const JOINTS: Readonly<Record<string, JointAt>> = {
  through: () => ({ type: "through" }),
  "half-blind": (_, thickness) => ({ type: "half_blind", lap: inches(thickness / 4) }),
  mitered: (width, thickness) => ({ type: "mitered", ...mitersAt(width, thickness) }),
  "half-tail mitered": (width, thickness) => ({
    type: "mitered",
    ...mitersAt(width, thickness),
    miterStyle: "half_tail",
  }),
  "mitered half-blind": () => ({ type: "mitered_half_blind" }),
  "wide mitered half-blind": (width, thickness) => ({
    type: "mitered_half_blind",
    ...mitersAt(width, thickness),
  }),
  "secret mitered": (_, thickness) => secretJoint(thickness / 3),
};

const SWEEP = Object.entries(JOINTS).flatMap(([name, jointAt]) =>
  WIDTHS.map((width) => ({ name, jointAt, width })),
);

const ALL_FIT_FROM = 4;

const END_SWEEP = SWEEP.filter(({ name }) => name !== "through");

function designs(width: number, jointAt: JointAt): ReadonlyArray<Design> {
  const layouts = width < EXTREMES_ONLY_FROM ? LAYOUTS : [MOST_TAILS, FEWEST_TAILS];
  return THICKNESSES.flatMap((thickness) => {
    const joint = jointAt(width, thickness);
    return layouts
      .filter(({ type }) => joint.type !== "secret_mitered" || type === "even")
      .flatMap((layout) =>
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
      );
  });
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

  it.each(SWEEP)(
    "fits one page with readable text for a $name joint on $width inch boards",
    ({ jointAt, width }) => {
      const markings: ReadonlyArray<Marking> = width < RULER_DECIDES_FROM ? MARKINGS : ["ruler"];
      const fits = designs(width, jointAt).flatMap((design) => {
        const evaluation = evaluate(design);
        return evaluation.kind === "fitted" ? [evaluation] : [];
      });
      expect(fits.length).toBeGreaterThan(0);
      if (width >= EXTREMES_ONLY_FROM) {
        const thicknesses = new Set(fits.map(({ design }) => design.tailBoard.thickness));
        expect(thicknesses.size).toBe(THICKNESSES.length);
      }
      for (const fitted of fits) {
        for (const marking of markings) {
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

  it.each(END_SWEEP)(
    "keeps the ends and their titles clear for a $name joint on $width inch boards",
    ({ jointAt, width }) => {
      const thicknesses = [THICKNESS.in.min, 0.75, 1.5, THICKNESS.in.max];
      const tried = thicknesses.map((thickness) =>
        makeDesign({
          joint: jointAt(width, thickness),
          layout: { type: "even", tails: 1, pinWidth: inches(thickness / 3 + 1 / 16) },
          width,
          tailThickness: thickness,
          pinThickness: thickness,
        }),
      );
      const fits = tried.flatMap((design) => {
        const evaluation = evaluate(design);
        return evaluation.kind === "fitted" ? [evaluation] : [];
      });
      expect(fits.length).toBeGreaterThan(0);
      if (width >= ALL_FIT_FROM) {
        expect(fits.length).toBe(thicknesses.length);
      }
      for (const fitted of fits) {
        for (const marking of MARKINGS) {
          const name = `${fitted.summary.lines.join(". ")}, ${marking}`;
          expect(endViewOverlaps(layoutFigure(fitted, marking)), name).toEqual([]);
          expect(endViewOverlaps(printFigure(fitted, marking).figure), name).toEqual([]);
        }
      }
    },
  );

  it("keeps the ends and their titles clear in text enlarged for a shrunk print", () => {
    const fitted = fittedOf(thick(4, secretJoint(0.5)));
    for (const marking of MARKINGS) {
      const { figure, scale } = printFigure(fitted, marking);
      expect(scale).toBeLessThan(1);
      expect(figure.fontSize).toBeGreaterThan(fitted.dimensions.fontSize);
      expect(endViewOverlaps(figure)).toEqual([]);
    }
  });
});
