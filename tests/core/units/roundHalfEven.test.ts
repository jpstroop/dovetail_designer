import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { roundHalfEven } from "../../../src/core/units/roundHalfEven";

describe("roundHalfEven", () => {
  it("rounds to the nearest whole number", () => {
    expect(roundHalfEven(2.4)).toBe(2);
    expect(roundHalfEven(2.6)).toBe(3);
  });

  it("rounds halves to the even neighbor", () => {
    expect(roundHalfEven(2.5)).toBe(2);
    expect(roundHalfEven(3.5)).toBe(4);
    expect(roundHalfEven(-1.5)).toBe(-2);
  });
});
