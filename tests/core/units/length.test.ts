import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Units } from "../../../src/core/units/length";
import { formatLength } from "../../../src/core/units/length";
import { lengthText } from "../../../src/core/units/length";
import { millimetersPer } from "../../../src/core/units/length";
import { parseLength } from "../../../src/core/units/length";
import { plainNumber } from "../../../src/core/units/length";
import { roundedDown } from "../../../src/core/units/length";
import { roundedNearest } from "../../../src/core/units/length";
import { roundedUp } from "../../../src/core/units/length";
import { typeableLength } from "../../../src/core/units/length";

describe("millimetersPer", () => {
  it("knows inches and millimeters", () => {
    expect(millimetersPer("in")).toBe(25.4);
    expect(millimetersPer("mm")).toBe(1);
  });
});

describe("parseLength", () => {
  it.each<[unknown, Units, number]>([
    [2, "in", 50.8],
    [0.75, "in", 19.05],
    [19, "mm", 19],
    ["3/4", "in", 19.05],
    ["1-1/2", "in", 38.1],
    ["1 1/2", "in", 38.1],
    [" 0.75 ", "in", 19.05],
    ['3/8"', "mm", 9.525],
    ["1/2in", "mm", 12.7],
    ["19mm", "in", 19],
    ["0", "in", 0],
    ["13/16", "in", 20.6375],
    ["15/64", "in", 5.953125],
    ["1 13/16", "in", 46.0375],
    ["1-13/16", "in", 46.0375],
    ["1 1⁄2″", "mm", 38.1],
    ["3⁄4", "in", 19.05],
  ])("reads %j in %s", (value, units, expected) => {
    expect(parseLength(value, units)).toBeCloseTo(expected, 9);
  });

  it.each([[true], [null], [[1]], [{}]])("rejects %j", (value) => {
    expect(() => parseLength(value, "in")).toThrow(/expected a length such as 0.75 or "3\/4"/);
  });

  it.each([[""], ["abc"], ["1-"], ["3/"], ["1.5/2"], ["-1"], ["1 2"], ["1.5 1/2"], ["113/"]])(
    "can't read %j",
    (value) => {
      expect(() => parseLength(value, "in")).toThrow(/cannot read .* as a length; use forms like/);
    },
  );

  it("rejects a zero denominator", () => {
    expect(() => parseLength("1/0", "in")).toThrow(/zero denominator/);
  });

  it("rejects negative and infinite lengths", () => {
    expect(() => parseLength(-1, "mm")).toThrow(/finite and not negative, got -1$/);
    expect(() => parseLength(Infinity, "mm")).toThrow(/got Infinity$/);
    expect(() => parseLength("9".repeat(400), "mm")).toThrow(/finite and not negative, got "9/);
  });
});

describe("formatLength", () => {
  it.each<[number, Units, string]>([
    [12.7, "mm", "12.7 mm"],
    [18, "mm", "18 mm"],
    [50.8, "in", "2″"],
    [19.05, "in", "3⁄4″"],
    [38.1, "in", "1 1⁄2″"],
    [1, "in", "~3⁄64″"],
    [0, "in", "0″"],
    [4.7625, "in", "3⁄16″"],
  ])("shows %f mm in %s as %s", (millimeters, units, expected) => {
    expect(formatLength(millimeters, units)).toBe(expected);
  });

  it("rounds a half 64th to the even one", () => {
    expect(formatLength(25.4 / 128, "in")).toBe("~0″");
  });

  it.each<[number, Units]>([
    [Number.NaN, "in"],
    [Number.POSITIVE_INFINITY, "in"],
    [Number.NEGATIVE_INFINITY, "mm"],
  ])("refuses %f mm in %s", (millimeters, units) => {
    expect(() => formatLength(millimeters, units)).toThrow(/^cannot show -?\w+ as a length$/);
  });

  it("shows the largest finite length", () => {
    expect(formatLength(Number.MAX_VALUE, "in")).toMatch(/^\d\.\d+e\+306″$/);
    expect(formatLength(Number.MAX_VALUE, "mm")).toBe(`${Number.MAX_VALUE} mm`);
  });
});

describe("typeableLength", () => {
  it.each<[number, Units, string]>([
    [152.4, "in", '6"'],
    [2.38125, "in", '3/32"'],
    [38.1, "in", '1 1/2"'],
    [0, "in", '0"'],
    [1, "in", '~3/64"'],
    [31, "in", '~1 7/32"'],
    [25.4 / 128, "in", '~0"'],
    [12.7, "mm", "12.7 mm"],
    [18, "mm", "18 mm"],
  ])("shows %f mm in %s as %s", (millimeters, units, expected) => {
    expect(typeableLength(millimeters, units)).toBe(expected);
  });

  it("reads back every 64th of an inch as the same length, whichever units are in use", () => {
    for (let count = 0; count <= 3 * 64; count += 1) {
      const millimeters = (count * 25.4) / 64;
      const text = typeableLength(millimeters, "in");
      expect(text).toMatch(/^[\d /]+"$/);
      expect(parseLength(text, "in")).toBeCloseTo(millimeters, 9);
      expect(parseLength(text, "mm")).toBeCloseTo(millimeters, 9);
    }
  });

  it("refuses a length that isn't finite", () => {
    expect(() => typeableLength(Number.NaN, "in")).toThrow(/^cannot show NaN as a length$/);
    expect(() => typeableLength(Infinity, "mm")).toThrow(/^cannot show Infinity as a length$/);
  });
});

describe("roundedNearest", () => {
  it.each<[number, Units, string]>([
    [4.5875, "in", "3⁄16″"],
    [4.3, "in", "11⁄64″"],
    [4.71, "in", "3⁄16″"],
    [7.54, "mm", "7.5 mm"],
    [7.56, "mm", "7.6 mm"],
  ])("rounds %f mm in %s to the nearest size shown exactly", (millimeters, units, text) => {
    expect(formatLength(roundedNearest(millimeters, units), units)).toBe(text);
  });
});

describe("roundedUp", () => {
  it.each<[number, Units, string]>([
    [4.5875, "in", "3⁄16″"],
    [4.3, "in", "11⁄64″"],
    [4.7625, "in", "3⁄16″"],
    [7.5875, "mm", "7.6 mm"],
    [7.51, "mm", "7.6 mm"],
    [7.5, "mm", "7.5 mm"],
  ])("never falls short of %f mm in %s", (millimeters, units, text) => {
    const rounded = roundedUp(millimeters, units);
    expect(rounded).toBeGreaterThanOrEqual(millimeters - 1e-6);
    expect(formatLength(rounded, units)).toBe(text);
  });
});

describe("roundedDown", () => {
  it.each<[number, Units, string]>([
    [2.14, "in", "5⁄64″"],
    [1.5875, "in", "1⁄16″"],
    [0.95, "mm", "0.9 mm"],
  ])("never goes over %f mm in %s", (millimeters, units, text) => {
    const rounded = roundedDown(millimeters, units);
    expect(rounded).toBeLessThanOrEqual(millimeters + 1e-6);
    expect(formatLength(rounded, units)).toBe(text);
  });
});

describe("plainNumber", () => {
  it("drops floating-point noise", () => {
    expect(plainNumber(150.00000000000003)).toBe("150");
    expect(plainNumber(6.5)).toBe("6.5");
  });
});

describe("lengthText", () => {
  it.each<[number, Units, string]>([
    [19.05, "in", "3/4"],
    [38.1, "in", "1-1/2"],
    [152.4, "in", "6"],
    [0, "in", "0"],
    [19, "in", "19mm"],
    [19.05, "mm", "19.05"],
    [140, "mm", "140"],
  ])("writes %f mm in %s as %s", (millimeters, units, text) => {
    expect(lengthText(millimeters, units)).toBe(text);
  });

  it("refuses a length that isn't finite", () => {
    expect(() => lengthText(Number.NaN, "in")).toThrow(/^cannot show NaN as a length$/);
  });

  it.each<[number, Units]>([
    [19.05, "in"],
    [46.0375, "in"],
    [19, "in"],
    [12.345, "mm"],
  ])("reads %f mm in %s back exactly", (millimeters, units) => {
    expect(parseLength(lengthText(millimeters, units), units)).toBeCloseTo(millimeters, 9);
  });
});
