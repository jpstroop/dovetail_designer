import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DOT_CLEARANCE } from "../../../src/ui/drawing/hatching";
import { DOT_SPACING } from "../../../src/ui/drawing/hatching";
import { HATCH_SPACING } from "../../../src/ui/drawing/hatching";
import { hatchLines } from "../../../src/ui/drawing/hatching";
import { stippleDots } from "../../../src/ui/drawing/hatching";

describe("hatchLines", () => {
  it("crosses a square at 45°, spaced evenly and clipped to its outline", () => {
    const side = 3 * HATCH_SPACING;
    const lines = hatchLines([
      [0, 0],
      [side, 0],
      [side, side],
      [0, side],
    ]);
    expect(lines).toHaveLength(5);
    for (const [start, end] of lines) {
      expect(end[0] - start[0]).toBeCloseTo(end[1] - start[1], 9);
      for (const [u, v] of [start, end]) {
        expect(u).toBeGreaterThanOrEqual(-1e-9);
        expect(u).toBeLessThanOrEqual(side + 1e-9);
        expect(v).toBeGreaterThanOrEqual(-1e-9);
        expect(v).toBeLessThanOrEqual(side + 1e-9);
      }
    }
    expect(lines[2]).toEqual([
      [0, 0],
      [side, side],
    ]);
  });

  it("leaves out a line that only touches a corner", () => {
    const lines = hatchLines([
      [0, 0],
      [-HATCH_SPACING / 3, 0],
      [0, HATCH_SPACING / 3],
    ]);
    expect(lines).toEqual([]);
  });

  it("hatches nothing for no outline", () => {
    expect(hatchLines([])).toEqual([]);
  });
});

describe("stippleDots", () => {
  it("dots a face in staggered rows on a fixed grid, leaving out dots on its outline", () => {
    const side = 2 * DOT_SPACING;
    const dots = stippleDots([
      [0, 0],
      [side, 0],
      [side, side],
      [0, side],
    ]);
    expect(dots).toEqual([
      [DOT_SPACING / 2, DOT_SPACING],
      [DOT_SPACING + DOT_SPACING / 2, DOT_SPACING],
    ]);
  });

  it("dots the even rows unshifted, below zero too, and only inside the face", () => {
    const side = 3 * DOT_SPACING;
    const dots = stippleDots([
      [-side, -side],
      [-0.1, -side],
      [-side, -0.1],
    ]);
    expect(dots).toHaveLength(2);
    expect(dots[0]).toEqual([-2 * DOT_SPACING, -2 * DOT_SPACING]);
    expect(dots[1]?.[0]).toBeCloseTo(-2.5 * DOT_SPACING, 9);
    expect(dots[1]?.[1]).toBe(-DOT_SPACING);
    for (const [u, v] of dots) {
      expect(u + v).toBeLessThan(-side - 0.1);
    }
  });

  it("dots a face that is not convex, clear of its outline, past a repeated corner", () => {
    const side = 4 * DOT_SPACING;
    const notch = 2 * DOT_SPACING;
    const face: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [side, 0],
      [side, notch],
      [notch, notch],
      [notch, notch],
      [notch, side],
      [0, side],
    ];
    const dots = stippleDots(face);
    expect(dots.length).toBeGreaterThan(0);
    for (const [u, v] of dots) {
      expect(u > notch + DOT_CLEARANCE && v > notch + DOT_CLEARANCE).toBe(false);
      expect(Math.min(u, v, side - u, side - v)).toBeGreaterThanOrEqual(DOT_CLEARANCE);
    }
    expect(dots).toContainEqual([DOT_SPACING / 2, 3 * DOT_SPACING]);
    expect(dots).toContainEqual([3 * DOT_SPACING + DOT_SPACING / 2, DOT_SPACING]);
  });

  it("dots nothing for no outline", () => {
    expect(stippleDots([])).toEqual([]);
  });
});
