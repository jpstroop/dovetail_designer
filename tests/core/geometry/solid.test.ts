import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { prism } from "../../../src/core/geometry/solid";

describe("prism", () => {
  it("sweeps an outline", () => {
    expect(prism([[0, 0, 0]], [0, 0, 2])).toEqual({
      kind: "prism",
      outline: [[0, 0, 0]],
      extrusion: [0, 0, 2],
    });
  });
});
