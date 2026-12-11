import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { rectangle } from "../../../src/core/geometry/point";

describe("rectangle", () => {
  it("runs counterclockwise from the lowest corner", () => {
    expect(rectangle([0, 1], [2, 3])).toEqual([
      [0, 2],
      [1, 2],
      [1, 3],
      [0, 3],
    ]);
  });
});
