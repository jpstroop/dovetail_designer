import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { faceOf } from "../../../src/core/geometry/face";

describe("faceOf", () => {
  it("turns a section's depth into the drawing's u, leftward", () => {
    expect(faceOf([[2, 3]])).toEqual([[-2, 3]]);
  });
});
