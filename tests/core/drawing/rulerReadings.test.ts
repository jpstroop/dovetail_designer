import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { rulerReadings } from "../../../src/core/drawing/rulerReadings";
import { rulerSpan } from "../../../src/core/drawing/rulerReadings";
import { evaluate } from "../../../src/core/evaluate";
import type { Fitted } from "../../../src/core/evaluate";
import type { Span } from "../../../src/core/geometry/point";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { edgesAt } from "../../../src/core/layout/pinLayout";
import { roundedUp } from "../../../src/core/units/length";
import { rounded } from "../../support/rounded";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

const TOLERANCE = 1e-6;

function tailSides({ layout }: Fitted): ReadonlyArray<Span> {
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

function designs(): ReadonlyArray<Design> {
  return WIDTHS.flatMap((width) =>
    TAIL_COUNTS.flatMap((tails) =>
      layoutsOf(tails).flatMap((layout) =>
        JOINTS.flatMap((joint) =>
          (["in", "mm"] as const).map((units) =>
            makeDesign({ width, layout, joint, units, pinThickness: 0.75 }),
          ),
        ),
      ),
    ),
  );
}

describe("rulerSpan", () => {
  it("gives each of evenly shared tails a whole inch, at least the board's width", () => {
    expect(rulerSpan(inches(6), centersOf(evenShares(inches(6), 4)), "in")).toBeCloseTo(
      inches(8),
      9,
    );
    expect(rulerSpan(inches(6), centersOf(evenShares(inches(6), 3)), "in")).toBeCloseTo(
      inches(6),
      9,
    );
    expect(rulerSpan(inches(5), centersOf(evenShares(inches(5), 2)), "in")).toBeCloseTo(
      inches(6),
      9,
    );
  });

  it("gives each of evenly shared tails a whole centimeter in millimeters", () => {
    expect(rulerSpan(145, centersOf(evenShares(145, 3)), "mm")).toBeCloseTo(150, 9);
    expect(rulerSpan(150, centersOf(evenShares(150, 3)), "mm")).toBeCloseTo(150, 9);
  });

  it("falls back to half-unit shares when whole ones would lay the ruler too steeply", () => {
    expect(rulerSpan(inches(2), centersOf(evenShares(inches(2), 5)), "in")).toBeCloseTo(
      inches(2.5),
      9,
    );
    expect(rulerSpan(32, centersOf(evenShares(32, 7)), "mm")).toBeCloseTo(35, 9);
    expect(rulerSpan(inches(2), centersOf(evenShares(inches(2), 7)), "in")).toBeCloseTo(
      inches(3.5),
      9,
    );
  });

  it("takes the shortest whole unit when the tails don't share the board evenly", () => {
    const uneven: ReadonlyArray<number> = [inches(1), inches(2.5), inches(5)];
    expect(rulerSpan(inches(6.2), uneven, "in")).toBeCloseTo(inches(7), 9);
    expect(rulerSpan(inches(6), uneven, "in")).toBeCloseTo(inches(6), 9);
    expect(rulerSpan(151, [20, 90], "mm")).toBeCloseTo(160, 9);
  });

  it("takes half units, then reading steps, for a board narrower than a unit", () => {
    expect(rulerSpan(inches(0.4), [inches(0.1)], "in")).toBeCloseTo(inches(0.5), 9);
    expect(rulerSpan(inches(0.2), [inches(0.05)], "in")).toBeCloseTo(inches(7 / 32), 9);
    expect(rulerSpan(4, [1], "mm")).toBeCloseTo(5, 9);
  });

  it("never lays a span shorter than the board, though the shares round below it", () => {
    for (const [width, tails] of [
      [9, 3],
      [15, 3],
      [18, 6],
    ] as const) {
      const span = rulerSpan(inches(width), centersOf(evenShares(inches(width), tails)), "in");
      expect(span).toBeGreaterThanOrEqual(inches(width));
      expect(span).toBeCloseTo(inches(width), 9);
    }
  });

  it("takes the board's own width when no step fits within twice it", () => {
    const width = CONFIG.ruler.readingStep.mm * 0.4;
    expect(rulerSpan(width, [width / 3], "mm")).toBe(width);
  });
});

describe("rulerReadings", () => {
  it("reads evenly shared tails' centers on half inches, and their sides' distances from them", () => {
    const width = inches(6);
    const result = rulerReadings(width, evenShares(width, 4), "in");
    expect(result.span).toBeCloseTo(inches(8), 9);
    expect(result.tails.map(({ center }) => rounded(center.reading / CONFIG.inch))).toEqual([
      1, 3, 5, 7,
    ]);
    const [first] = result.tails;
    expect(first?.sides).toEqual(evenShares(width, 4)[0]);
    expect(first?.center.at).toBeCloseTo(inches(0.75), 9);
    expect(first?.toSide).toBeCloseTo(inches(0.375), 9);
    expect(result.offBy).toBe(0);
  });

  it("rounds to the nearest 1⁄32″ and says how far off the board a center can be", () => {
    const result = rulerReadings(inches(6.2), [[inches(1), inches(2.2)]], "in");
    expect(result.span).toBeCloseTo(inches(7), 9);
    const [tail] = result.tails;
    expect(((tail?.center.reading ?? 0) / CONFIG.inch) * 32).toBeCloseTo(58, 9);
    expect(((tail?.toSide ?? 0) / CONFIG.inch) * 32).toBeCloseTo(19, 9);
    const exact = (inches(1.6) * 7) / 6.2;
    const off = (Math.abs((tail?.center.reading ?? 0) - exact) * 6.2) / 7;
    expect(result.offBy).toBeGreaterThanOrEqual(off);
    expect(result.offBy).toBeCloseTo(inches(1 / 64), 9);
  });

  it("rounds to the nearest 0.5 mm in millimeters", () => {
    const result = rulerReadings(151, [[20, 34.1]], "mm");
    expect(result.span).toBe(160);
    expect(result.tails[0]?.center.reading).toBe(28.5);
    expect(result.tails[0]?.toSide).toBe(7);
    expect(result.offBy).toBeCloseTo(0.2, 9);
  });

  it("carries each center back onto the tail's and gives its sides' distances from it", () => {
    let fitted = 0;
    for (const design of designs()) {
      const evaluation = evaluate(design);
      if (evaluation.kind === "failed") {
        continue;
      }
      fitted += 1;
      const { width, units } = evaluation.design;
      const sides = tailSides(evaluation);
      const result = rulerReadings(width, sides, units);
      const step = CONFIG.ruler.readingStep[units];
      const onStep = (length: number): boolean =>
        Math.abs(length / step - Math.round(length / step)) < TOLERANCE;
      expect(result.span).toBeGreaterThanOrEqual(width);
      expect(result.span).toBeLessThanOrEqual(CONFIG.ruler.longest * width + TOLERANCE);
      expect(result.offBy).toBeLessThanOrEqual(roundedUp(step / 2, units) + TOLERANCE);
      expect(result.tails).toHaveLength(sides.length);
      result.tails.forEach(({ center, toSide }, index) => {
        const [low, high] = sides[index] ?? [Number.NaN, Number.NaN];
        const middle = (low + high) / 2;
        const carried = (center.reading * width) / result.span;
        expect(Math.abs(carried - middle)).toBeLessThanOrEqual(result.offBy + TOLERANCE);
        expect(onStep(center.reading)).toBe(true);
        for (const distance of [middle - low, high - middle]) {
          expect(Math.abs(toSide - distance)).toBeLessThanOrEqual(step / 2 + TOLERANCE);
        }
        expect(onStep(toSide)).toBe(true);
      });
    }
    expect(fitted).toBeGreaterThan(designs().length / 2);
  });

  it("reads the even layout's tail centers on half inches, or half centimeters", () => {
    const inch = fittedOf(
      makeDesign({ layout: { type: "even", tails: 4, pinWidth: inches(0.5) } }),
    );
    const inchReadings = rulerReadings(inch.design.width, tailSides(inch), "in");
    expect(inchReadings.span).toBeCloseTo(inches(8), 9);
    expect(inchReadings.tails.map(({ center }) => rounded(center.reading / CONFIG.inch))).toEqual([
      1, 3, 5, 7,
    ]);
    const metric = fittedOf({
      ...makeDesign({ units: "mm", layout: { type: "even", tails: 3, pinWidth: 12 } }),
      width: 145,
    });
    const metricReadings = rulerReadings(145, tailSides(metric), "mm");
    expect(metricReadings.span).toBeCloseTo(150, 9);
    expect(metricReadings.tails.map(({ center }) => rounded(center.reading))).toEqual(
      [25, 75, 125].map(rounded),
    );
  });

  it("finds every reading exact on a joint whose sides fall on 1⁄32″ marks", () => {
    const fitted = fittedOf({
      ...makeDesign({ width: 8, layout: { type: "even", tails: 4, pinWidth: inches(0.5) } }),
      slope: 6,
    });
    const result = rulerReadings(fitted.design.width, tailSides(fitted), "in");
    expect(result.span).toBeCloseTo(inches(8), 9);
    expect(result.offBy).toBe(0);
  });
});
