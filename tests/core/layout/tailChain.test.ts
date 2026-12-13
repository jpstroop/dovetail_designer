import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Span } from "../../../src/core/geometry/point";
import { seededRandom } from "../../../src/core/layout/seededRandom";
import type { ChainMarks } from "../../../src/core/layout/tailChain";
import type { TailChain } from "../../../src/core/layout/tailChain";
import { fitChain } from "../../../src/core/layout/tailChain";
import { marksIn } from "../../../src/core/layout/tailChain";

const TOLERANCE = 1e-9;

const CHAIN: TailChain = {
  tails: [
    { widths: [4, 8], shift: 1 },
    { widths: [8, 16], shift: 0 },
    { widths: [8, 16], shift: 0 },
    { widths: [4, 8], shift: -1 },
  ],
  first: 0,
  last: 60,
  pins: [3, 9],
};
const MARKS: ChainMarks = { step: 2.5, offset: 1 };

function fitted(chain: TailChain, marks: ChainMarks | undefined, seed = 1): ReadonlyArray<Span> {
  return fitChain(chain, marks, seededRandom(seed)) ?? [];
}

function expectFits(chain: TailChain, edges: ReadonlyArray<Span>): void {
  expect(edges).toHaveLength(chain.tails.length);
  expect(edges[0]?.[0]).toBeCloseTo(chain.first, 9);
  expect(edges.at(-1)?.[1]).toBeCloseTo(chain.last, 9);
  edges.forEach(([low, high], index) => {
    const [least, most] = chain.tails[index]?.widths ?? [0, 0];
    expect(high - low).toBeGreaterThanOrEqual(least - TOLERANCE);
    expect(high - low).toBeLessThanOrEqual(most + TOLERANCE);
    const above = edges[index + 1];
    if (above !== undefined) {
      expect(above[0] - high).toBeGreaterThanOrEqual(chain.pins[0] - TOLERANCE);
      expect(above[0] - high).toBeLessThanOrEqual(chain.pins[1] + TOLERANCE);
    }
  });
}

function onMark(at: number, { step, offset }: ChainMarks): boolean {
  const steps = (at + offset) / step;
  return Math.abs(steps - Math.round(steps)) < TOLERANCE;
}

describe("marksIn", () => {
  it("gives the marks from one place to another, ends included", () => {
    expect(marksIn([1.5, 9], MARKS)).toEqual([1.5, 4, 6.5, 9]);
    expect(marksIn([1.5 + CONFIG.fitSlack, 2], MARKS)).toEqual([1.5]);
  });

  it("gives none between two marks", () => {
    expect(marksIn([2, 3], MARKS)).toEqual([]);
  });
});

describe("fitChain", () => {
  it("fits the tails and pins from the first edge to the last, within their widths", () => {
    expectFits(CHAIN, fitted(CHAIN, undefined));
  });

  it("puts every tail's center, shifted, on a mark", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const edges = fitted(CHAIN, MARKS, seed);
      expectFits(CHAIN, edges);
      edges.forEach(([low, high], index) => {
        const shift = CHAIN.tails[index]?.shift ?? Number.NaN;
        expect(onMark((low + high) / 2 + shift, MARKS)).toBe(true);
      });
    }
  });

  it("gives the same fit for the same chances, and picks among the fits by them", () => {
    expect(fitted(CHAIN, MARKS, 7)).toEqual(fitted(CHAIN, MARKS, 7));
    const fits = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => JSON.stringify(fitted(CHAIN, MARKS, seed))),
    );
    expect(fits.size).toBeGreaterThan(1);
  });

  it("fits a single tail between its edges", () => {
    const single: TailChain = {
      tails: [{ widths: [5, 20], shift: 0 }],
      first: 2,
      last: 12,
      pins: [1, 2],
    };
    expect(fitted(single, undefined)).toEqual([[2, 12]]);
    expect(fitted(single, { step: 7, offset: 0 })).toEqual([[2, 12]]);
    expect(fitChain(single, { step: 4, offset: 0 }, seededRandom(1))).toBeUndefined();
  });

  it("gives nothing when the tails and pins can't fill the chain, or overfill it", () => {
    expect(fitChain({ ...CHAIN, last: 200 }, undefined, seededRandom(1))).toBeUndefined();
    expect(fitChain({ ...CHAIN, last: 20 }, undefined, seededRandom(1))).toBeUndefined();
  });

  it("gives nothing when no centers on the marks fit", () => {
    const exact: TailChain = {
      tails: [
        { widths: [10, 10], shift: 0 },
        { widths: [10, 10], shift: 0 },
      ],
      first: 0,
      last: 25,
      pins: [5, 5],
    };
    expect(fitted(exact, undefined)).toEqual([
      [0, 10],
      [15, 25],
    ]);
    expect(fitChain(exact, { step: 4, offset: 0 }, seededRandom(1))).toBeUndefined();
    expect(fitted(exact, { step: 5, offset: 0 })).toEqual([
      [0, 10],
      [15, 25],
    ]);
  });
});
