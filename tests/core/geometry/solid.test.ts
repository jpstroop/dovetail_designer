import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { prism } from "../../../src/core/geometry/solid";
import { sides } from "../../../src/core/geometry/solid";

describe("prism", () => {
  it("sweeps an outline", () => {
    expect(prism([[0, 0, 0]], [0, 0, 2])).toEqual({
      kind: "prism",
      outline: [[0, 0, 0]],
      extrusion: [0, 0, 2],
    });
  });
});

describe("sides", () => {
  it("joins each side of one outline to the matching side of the other", () => {
    expect(
      sides(
        [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
        ],
        [
          [0, 0, 1],
          [1, 0, 1],
          [0, 1, 1],
        ],
      ),
    ).toEqual([
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 1],
        [0, 0, 1],
      ],
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 1, 1],
        [1, 0, 1],
      ],
      [
        [0, 1, 0],
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 1],
      ],
    ]);
  });

  it("joins only the corners both outlines have", () => {
    expect(
      sides(
        [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
        ],
        [
          [0, 0, 1],
          [1, 0, 1],
        ],
      ),
    ).toEqual([
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 1],
        [0, 0, 1],
      ],
      [
        [1, 0, 0],
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 1],
      ],
    ]);
  });
});
