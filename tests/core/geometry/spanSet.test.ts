import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { pick } from "../../../src/core/geometry/spanSet";
import { spanSet } from "../../../src/core/geometry/spanSet";
import { widened } from "../../../src/core/geometry/spanSet";
import { within } from "../../../src/core/geometry/spanSet";

const SLACK = CONFIG.fitSlack;

describe("spanSet", () => {
  it("sorts spans and merges those that overlap or meet", () => {
    expect(
      spanSet([
        [5, 6],
        [0, 1],
        [1, 2],
        [1.5, 3],
        [8, 8],
      ]),
    ).toEqual([
      [0, 3],
      [5, 6],
      [8, 8],
    ]);
  });

  it("merges spans apart by no more than the slack, and keeps the rest apart", () => {
    expect(
      spanSet([
        [0, 1],
        [1 + SLACK / 2, 2],
      ]),
    ).toEqual([[0, 2]]);
    expect(
      spanSet([
        [0, 1],
        [1 + 2 * SLACK, 2],
      ]),
    ).toHaveLength(2);
    expect(spanSet([])).toEqual([]);
  });

  it("keeps a span inside another whole", () => {
    expect(
      spanSet([
        [0, 10],
        [2, 3],
      ]),
    ).toEqual([[0, 10]]);
  });
});

describe("widened", () => {
  it("adds a span to every point, merging what comes to overlap", () => {
    expect(
      widened(
        [
          [0, 1],
          [3, 4],
        ],
        [1, 3],
      ),
    ).toEqual([[1, 7]]);
    expect(widened([[0, 0]], [2, 2])).toEqual([[2, 2]]);
  });
});

describe("within", () => {
  it("keeps the points inside a window", () => {
    const set = spanSet([
      [0, 2],
      [4, 6],
      [8, 9],
    ]);
    expect(within(set, [1, 5])).toEqual([
      [1, 2],
      [4, 5],
    ]);
    expect(within(set, [10, 11])).toEqual([]);
  });

  it("meets a span that misses the window by no more than the slack at the window's nearer end", () => {
    expect(within([[0, 1]], [1 + SLACK / 2, 2])).toEqual([[1 + SLACK / 2, 1 + SLACK / 2]]);
    expect(within([[2 + SLACK / 2, 3]], [1, 2])).toEqual([[2, 2]]);
    expect(within([[0, 1]], [1 + 2 * SLACK, 2])).toEqual([]);
  });
});

describe("pick", () => {
  const set = spanSet([
    [0, 1],
    [3, 6],
  ]);

  it("picks evenly along the set's length", () => {
    expect(pick(set, 0, -1)).toBe(0);
    expect(pick(set, 0.2, -1)).toBeCloseTo(0.8, 12);
    expect(pick(set, 0.5, -1)).toBeCloseTo(4, 12);
    expect(pick(set, 0.999999, -1)).toBeCloseTo(6, 4);
  });

  it("picks evenly among points when the set has no length", () => {
    const points = spanSet([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
    expect(pick(points, 0, -1)).toBe(1);
    expect(pick(points, 0.5, -1)).toBe(2);
    expect(pick(points, 0.9, -1)).toBe(3);
  });

  it("gives the fallback for an empty set", () => {
    expect(pick([], 0.5, -1)).toBe(-1);
  });
});
