import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { formatSlope } from "../../../src/core/units/slope";
import { parseSlope } from "../../../src/core/units/slope";
import { slopeDegrees } from "../../../src/core/units/slope";
import { slopeInset } from "../../../src/core/units/slope";

describe("parseSlope", () => {
  it.each([
    ["1:7", 7],
    [" 1 : 8 ", 8],
    ["1:6.5", 6.5],
    ["1:3", 3],
  ])("reads %j", (text, run) => {
    expect(parseSlope(text)).toBe(run);
  });

  it("rejects anything but text", () => {
    expect(() => parseSlope(7)).toThrow(/expected a ratio such as "1:7", got 7/);
  });

  it.each([["7"], ["2:7"], ["1:"], ["1:-7"], ["14deg"]])("rejects %j", (text) => {
    expect(() => parseSlope(text)).toThrow(/must look like "1:7"/);
  });

  it.each([["1:0"], [`1:${"9".repeat(400)}`]])("rejects a zero or infinite run", (text) => {
    expect(() => parseSlope(text)).toThrow(/greater than zero/);
  });
});

describe("slopeDegrees", () => {
  it("is the angle away from square", () => {
    expect(slopeDegrees(1)).toBeCloseTo(45, 9);
    expect(slopeDegrees(7)).toBeCloseTo(8.130102, 6);
  });
});

describe("slopeInset", () => {
  it("moves one for every N of depth", () => {
    expect(slopeInset(7, 14)).toBeCloseTo(2, 12);
  });
});

describe("formatSlope", () => {
  it("writes 1:N", () => {
    expect(formatSlope(7)).toBe("1:7");
    expect(formatSlope(6.5)).toBe("1:6.5");
  });
});
