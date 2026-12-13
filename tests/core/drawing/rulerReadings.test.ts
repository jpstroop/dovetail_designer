import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import type { RulerSpan } from "../../../src/core/drawing/rulerReadings";
import { findRuler } from "../../../src/core/drawing/rulerReadings";
import { rulerReadings } from "../../../src/core/drawing/rulerReadings";
import { rulerSpan } from "../../../src/core/drawing/rulerReadings";
import { evaluate } from "../../../src/core/evaluate";
import type { Fitted } from "../../../src/core/evaluate";
import type { Span } from "../../../src/core/geometry/point";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { edgesAt } from "../../../src/core/layout/pinLayout";
import type { Units } from "../../../src/core/units/length";
import { roundedUp } from "../../../src/core/units/length";
import { rounded } from "../../support/rounded";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const TOLERANCE = 1e-6;

function tailSides({ layout }: Pick<Fitted, "layout">): ReadonlyArray<Span> {
  return layout.tails.map((tail) => edgesAt(tail, -layout.inset));
}

function centersOf(sides: ReadonlyArray<Span>): ReadonlyArray<number> {
  return sides.map(([low, high]) => (low + high) / 2);
}

function evenShares(width: number, count: number): ReadonlyArray<Span> {
  const share = width / count;
  return Array.from({ length: count }, (_, index): Span => [
    (index + 0.25) * share,
    (index + 0.75) * share,
  ]);
}

const WIDTHS = [2.5, 4, 6, 7.3, 11.75, 16];
const TAIL_COUNTS = [1, 2, 3, 5, 8];
const JOINTS: ReadonlyArray<Joint> = [
  { type: "through" },
  { type: "half_blind", lap: inches(0.1875) },
  halfTailJoint(),
  secretJoint(),
];

function layoutsOf(tails: number): ReadonlyArray<Layout> {
  return [
    { type: "even", tails, pinWidth: inches(0.25) },
    { type: "even", tails, pinWidth: inches(0.25), endPins: "full" },
    { type: "graduated", tails, pinWidth: inches(0.25), ratio: 1.3 },
    { type: "random", tails, seed: 7, pinWidthMin: inches(0.2), pinWidthMax: inches(0.4) },
    {
      type: "custom",
      pinWidths: Array.from({ length: tails + 1 }, (_, index) => inches(0.2 + 0.05 * index)),
      tailWeights: Array.from({ length: tails }, (_, index) => 1 + (index % 3)),
    },
  ];
}

const UNITS = ["in", "mm"] as const;

function ladder(units: Units): ReadonlyArray<number> {
  return [...CONFIG.ruler.marks[units], CONFIG.ruler.readingStep[units]];
}

function candidates(width: number, units: Units): ReadonlyArray<number> {
  const grid = CONFIG.ruler.spanStep[units];
  const first = Math.ceil((CONFIG.ruler.shortest * width) / grid - TOLERANCE);
  const last = Math.floor((CONFIG.ruler.longest * width) / grid + TOLERANCE);
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * grid);
}

function carriesWithin(
  width: number,
  centers: ReadonlyArray<number>,
  { span, step }: RulerSpan,
  units: Units,
): boolean {
  return centers.every(
    (at) =>
      Math.abs((Math.round((at * span) / width / step) * step * width) / span - at) <=
      CONFIG.ruler.tolerance[units] + TOLERANCE,
  );
}

function fittedSweep(): ReadonlyArray<Fitted> {
  return designs().flatMap((design) => {
    const evaluation = evaluate(design);
    return evaluation.kind === "failed" ? [] : [evaluation];
  });
}

function designs(): ReadonlyArray<Design> {
  return WIDTHS.flatMap((width) =>
    TAIL_COUNTS.flatMap((tails) =>
      layoutsOf(tails).flatMap((layout) =>
        JOINTS.flatMap((joint) =>
          UNITS.map((units) => makeDesign({ width, layout, joint, units, pinThickness: 0.75 })),
        ),
      ),
    ),
  );
}

describe("rulerSpan", () => {
  it("gives each of evenly shared tails a whole inch, its center on a half-inch mark", () => {
    const half = CONFIG.ruler.marks.in[0];
    for (const [width, tails, span] of [
      [6, 4, 8],
      [6, 3, 9],
      [5, 2, 8],
    ] as const) {
      const chosen = rulerSpan(inches(width), centersOf(evenShares(inches(width), tails)), "in");
      expect(chosen.span).toBeCloseTo(inches(span), 9);
      expect(chosen.step).toBe(half);
    }
  });

  it("gives each of evenly shared tails a whole centimeter in millimeters", () => {
    expect(rulerSpan(145, centersOf(evenShares(145, 3)), "mm")).toEqual({ span: 210, step: 5 });
    expect(rulerSpan(150, centersOf(evenShares(150, 3)), "mm")).toEqual({ span: 210, step: 5 });
  });

  it("finds whole-unit shares for even tails wherever such a span lies in range", () => {
    let found = 0;
    for (const units of UNITS) {
      const unit = units === "in" ? CONFIG.inch : 10;
      for (let width = 2 * unit; width <= 20 * unit; width += unit / 4) {
        for (let tails = 1; tails <= 10; tails += 1) {
          const shares = candidates(width, units).filter((span) => {
            const each = span / tails / unit;
            return Math.abs(each - Math.round(each)) < TOLERANCE;
          });
          if (shares.length === 0) {
            continue;
          }
          found += 1;
          const centers = centersOf(evenShares(width, tails));
          const chosen = rulerSpan(width, centers, units);
          expect(chosen.step).toBe(CONFIG.ruler.marks[units][0]);
          expect(chosen.span).toBeCloseTo(shares[0] ?? Number.NaN, 9);
          for (const at of centers) {
            const halves = (2 * at * chosen.span) / width / unit;
            expect(Math.abs(halves - Math.round(halves))).toBeLessThan(TOLERANCE);
          }
        }
      }
    }
    expect(found).toBeGreaterThan(100);
  });

  it("lays every span from 1¼ to 2 times the board's width, in half inches or centimeters", () => {
    for (const { design, layout } of fittedSweep()) {
      const { width, units } = design;
      const { span } = rulerSpan(width, centersOf(tailSides({ layout })), units);
      const grids = span / CONFIG.ruler.spanStep[units];
      expect(span).toBeGreaterThanOrEqual(CONFIG.ruler.shortest * width - TOLERANCE);
      expect(span).toBeLessThanOrEqual(CONFIG.ruler.longest * width + TOLERANCE);
      expect(Math.abs(grids - Math.round(grids))).toBeLessThan(TOLERANCE);
    }
  });

  it("takes the coarsest marks that carry every center close enough, on the shortest span", () => {
    const chosenSteps = new Set<number>();
    for (const { design, layout } of fittedSweep()) {
      const { width, units } = design;
      const centers = centersOf(tailSides({ layout }));
      const chosen = rulerSpan(width, centers, units);
      chosenSteps.add(chosen.step / CONFIG.ruler.readingStep[units]);
      expect(carriesWithin(width, centers, chosen, units)).toBe(true);
      const marks = ladder(units);
      const rung = marks.indexOf(chosen.step);
      expect(rung).toBeGreaterThanOrEqual(0);
      for (const span of candidates(width, units)) {
        for (const step of marks.slice(0, rung)) {
          expect(carriesWithin(width, centers, { span, step }, units)).toBe(false);
        }
        if (span < chosen.span - TOLERANCE) {
          expect(carriesWithin(width, centers, { span, step: chosen.step }, units)).toBe(false);
        }
      }
    }
    expect(chosenSteps.size).toBeGreaterThan(2);
  });

  it("falls back to 1⁄32″ marks on the shortest span when no coarser marks carry close enough", () => {
    const width = inches(6.2);
    const centers = Array.from(
      { length: 20 },
      (_, index) => ((index + 0.5) * width) / 20 + inches(0.01) * ((index * 7) % 3),
    );
    const chosen = rulerSpan(width, centers, "in");
    expect(chosen.step).toBe(CONFIG.ruler.readingStep.in);
    expect(chosen.span).toBeCloseTo(inches(8), 9);
    expect(carriesWithin(width, centers, chosen, "in")).toBe(true);
    for (const span of candidates(width, "in")) {
      for (const step of CONFIG.ruler.marks.in) {
        expect(carriesWithin(width, centers, { span, step }, "in")).toBe(false);
      }
    }
  });

  it("takes a longer span when it lands the readings on coarser marks", () => {
    const uneven: ReadonlyArray<number> = [inches(1), inches(2.5), inches(5)];
    const chosen = rulerSpan(inches(6.2), uneven, "in");
    expect(chosen.span).toBeCloseTo(inches(11.5), 9);
    expect(chosen.step).toBe(CONFIG.inch / 8);
    expect(rulerSpan(151, [20, 90], "mm")).toEqual({ span: 190, step: 1 });
  });

  it("lays a board too narrow for any span tried in reading steps", () => {
    const narrow = rulerSpan(inches(0.2), [inches(0.05)], "in");
    expect(narrow.span).toBeCloseTo(inches(0.25), 9);
    expect(narrow.step).toBe(CONFIG.inch / 16);
    expect(rulerSpan(4, [1], "mm")).toEqual({ span: 5, step: 1 });
    expect(rulerSpan(1e-9, [5e-10], "mm").span).toBe(CONFIG.ruler.readingStep.mm);
  });
});

describe("findRuler", () => {
  it("tries each step in turn, at each the spans from the shortest, and gives the first found", () => {
    const tried: Array<RulerSpan> = [];
    const found = findRuler(100, "mm", [5, 1], (ruler) => {
      tried.push(ruler);
      return ruler.span === 140 && ruler.step === 1 ? "found" : undefined;
    });
    expect(found).toBe("found");
    expect(tried.map(({ span, step }) => `${span}/${step}`)).toEqual([
      ...[130, 140, 150, 160, 170, 180, 190, 200].map((span) => `${span}/5`),
      "130/1",
      "140/1",
    ]);
  });

  it("tries only the shortest spans when told how many, and gives nothing when none fits", () => {
    const tried: Array<number> = [];
    const found = findRuler<string>(
      100,
      "mm",
      [5],
      ({ span }) => {
        tried.push(span);
        return undefined;
      },
      2,
    );
    expect(found).toBeUndefined();
    expect(tried).toEqual([130, 140]);
  });
});

describe("rulerReadings", () => {
  it("reads on the ruler the tails were fitted to, when given", () => {
    const result = rulerReadings(100, [[10, 20]], "mm", { span: 200, step: 5 });
    expect(result.span).toBe(200);
    expect(result.step).toBe(5);
    expect(result.tails[0]?.center.reading).toBe(30);
    expect(result.offBy).toBe(0);
  });

  it("reads evenly shared tails' centers on half inches, and their sides' distances from them", () => {
    const width = inches(6);
    const result = rulerReadings(width, evenShares(width, 4), "in", undefined);
    expect(result.span).toBeCloseTo(inches(8), 9);
    expect(result.step).toBe(CONFIG.ruler.marks.in[0]);
    expect(result.tails.map(({ center }) => rounded(center.reading / CONFIG.inch))).toEqual([
      1, 3, 5, 7,
    ]);
    const [first] = result.tails;
    expect(first?.sides).toEqual(evenShares(width, 4)[0]);
    expect(first?.center.at).toBeCloseTo(inches(0.75), 9);
    expect(first?.toSide).toBeCloseTo(inches(0.375), 9);
    expect(result.offBy).toBe(0);
  });

  it("rounds centers to the chosen marks, sides to 1⁄32″, and says how far off a center is", () => {
    const result = rulerReadings(inches(6.2), [[inches(1), inches(2.2)]], "in", undefined);
    expect(result.span).toBeCloseTo(inches(12), 9);
    expect(result.step).toBe(CONFIG.inch / 8);
    const [tail] = result.tails;
    expect(((tail?.center.reading ?? 0) / CONFIG.inch) * 8).toBeCloseTo(25, 9);
    expect(((tail?.toSide ?? 0) / CONFIG.inch) * 32).toBeCloseTo(19, 9);
    const exact = (inches(1.6) * 12) / 6.2;
    const off = (Math.abs((tail?.center.reading ?? 0) - exact) * 6.2) / 12;
    expect(result.offBy).toBeGreaterThanOrEqual(off);
    expect(result.offBy).toBeCloseTo(inches(1 / 64), 9);
  });

  it("rounds centers to the chosen marks and sides to 0.5 mm in millimeters", () => {
    const result = rulerReadings(151, [[20, 34.1]], "mm", undefined);
    expect(result.span).toBe(250);
    expect(result.step).toBe(5);
    expect(result.tails[0]?.center.reading).toBe(45);
    expect(result.tails[0]?.toSide).toBe(7);
    expect(result.offBy).toBeCloseTo(0.2, 9);
  });

  it("carries each center back onto the tail's and gives its sides' distances from it", () => {
    const sweep = fittedSweep();
    for (const evaluation of sweep) {
      const { width, units } = evaluation.design;
      const sides = tailSides(evaluation);
      const result = rulerReadings(width, sides, units, evaluation.layout.ruler);
      const onStep = (length: number, step: number): boolean =>
        Math.abs(length / step - Math.round(length / step)) < TOLERANCE;
      const fine = CONFIG.ruler.readingStep[units];
      expect(result).toMatchObject(
        evaluation.layout.ruler ?? rulerSpan(width, centersOf(sides), units),
      );
      expect(result.offBy).toBeLessThanOrEqual(
        roundedUp(CONFIG.ruler.tolerance[units], units) + TOLERANCE,
      );
      expect(result.tails).toHaveLength(sides.length);
      result.tails.forEach(({ center, toSide }, index) => {
        const [low, high] = sides[index] ?? [Number.NaN, Number.NaN];
        const middle = (low + high) / 2;
        const carried = (center.reading * width) / result.span;
        expect(Math.abs(carried - middle)).toBeLessThanOrEqual(result.offBy + TOLERANCE);
        expect(onStep(center.reading, result.step)).toBe(true);
        for (const distance of [middle - low, high - middle]) {
          expect(Math.abs(toSide - distance)).toBeLessThanOrEqual(fine / 2 + TOLERANCE);
        }
        expect(onStep(toSide, fine)).toBe(true);
      });
    }
    expect(sweep.length).toBeGreaterThan(designs().length / 2);
  });

  it("reads the even layout's tail centers on half inches, or half centimeters", () => {
    const inch = fittedOf(
      makeDesign({ layout: { type: "even", tails: 4, pinWidth: inches(0.5) } }),
    );
    const inchReadings = rulerReadings(inch.design.width, tailSides(inch), "in", undefined);
    expect(inchReadings.span).toBeCloseTo(inches(8), 9);
    expect(inchReadings.tails.map(({ center }) => rounded(center.reading / CONFIG.inch))).toEqual([
      1, 3, 5, 7,
    ]);
    const metric = fittedOf({
      ...makeDesign({ units: "mm", layout: { type: "even", tails: 3, pinWidth: 12 } }),
      width: 145,
    });
    const metricReadings = rulerReadings(145, tailSides(metric), "mm", undefined);
    expect(metricReadings.span).toBeCloseTo(210, 9);
    expect(metricReadings.tails.map(({ center }) => rounded(center.reading))).toEqual(
      [35, 105, 175].map(rounded),
    );
  });

  it("finds every reading exact on a joint whose centers fall on the chosen marks", () => {
    const fitted = fittedOf({
      ...makeDesign({ width: 8, layout: { type: "even", tails: 4, pinWidth: inches(0.5) } }),
      slope: 6,
    });
    const result = rulerReadings(fitted.design.width, tailSides(fitted), "in", undefined);
    expect(result.span).toBeCloseTo(inches(12), 9);
    expect(result.offBy).toBe(0);
  });
});
