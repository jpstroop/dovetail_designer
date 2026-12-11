import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { nextSeed } from "../../../src/ui/controls/seed";

describe("nextSeed", () => {
  it("never gives the current seed", () => {
    expect(nextSeed(1, 0)).toBe(2);
    expect(nextSeed(1, 0.99999)).toBe(0);
    expect(nextSeed(999, 0)).toBe(0);
  });
});
