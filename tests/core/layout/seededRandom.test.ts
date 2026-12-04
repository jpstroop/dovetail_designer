import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { seededRandom } from "../../../src/core/layout/seededRandom";

function draw(seed: number, count: number): ReadonlyArray<number> {
  const next = seededRandom(seed);
  return Array.from({ length: count }, () => next());
}

describe("seededRandom", () => {
  it("gives the same numbers for the same seed", () => {
    expect(draw(42, 5)).toEqual(draw(42, 5));
  });

  it("gives different numbers for another seed", () => {
    expect(draw(42, 5)).not.toEqual(draw(43, 5));
  });

  it("stays from 0 up to 1", () => {
    for (const value of draw(7, 1000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
