import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { miterEdgesOf } from "../../../src/core/joint/miterEdges";

describe("miterEdgesOf", () => {
  it("gives a secret mitered joint plain miters at its edges, set or spaced like half tails", () => {
    expect(miterEdgesOf({ type: "secret_mitered", lap: 5 })).toEqual({ width: undefined });
    expect(miterEdgesOf({ type: "secret_mitered", lap: 5, edge: 9 })).toEqual({ width: 9 });
    expect(miterEdgesOf({ type: "mitered_half_blind" })).toBeUndefined();
  });
});
