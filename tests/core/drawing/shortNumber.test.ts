import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { shortNumber } from "../../../src/core/drawing/shortNumber";

describe("shortNumber", () => {
  it("rounds to ten-thousandths", () => {
    expect(shortNumber(1 / 3)).toBe(0.3333);
    expect(shortNumber(-2.00005)).toBe(-2);
    expect(shortNumber(12)).toBe(12);
  });
});
