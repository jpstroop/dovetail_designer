import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Quantity } from "../../../src/core/questions/quantity";
import { readQuantity } from "../../../src/core/questions/quantity";
import { showQuantity } from "../../../src/core/questions/quantity";

const LENGTHS: ReadonlyArray<Quantity> = [
  "width",
  "thickness",
  "proud",
  "chamfer",
  "lap",
  "miter",
  "pinWidth",
];

describe("readQuantity", () => {
  it("reads every length in the design's units, fractions and units included", () => {
    for (const quantity of LENGTHS) {
      expect(readQuantity(quantity, "1-1/2", "in")).toBeCloseTo(38.1);
      expect(readQuantity(quantity, "19", "mm")).toBe(19);
      expect(readQuantity(quantity, "3/4in", "mm")).toBeCloseTo(19.05);
      expect(() => readQuantity(quantity, "wide", "in")).toThrow(/cannot read "wide" as a length/);
    }
  });

  it("reads the slope as 1:N", () => {
    expect(readQuantity("slope", "1:6.5", "in")).toBe(6.5);
    expect(() => readQuantity("slope", "7", "in")).toThrow(/must look like "1:7"/);
  });

  it("reads counts as whole numbers", () => {
    for (const quantity of ["tails", "seed"] as const) {
      expect(readQuantity(quantity, " 12 ", "in")).toBe(12);
      expect(() => readQuantity(quantity, "2.5", "in")).toThrow(/^enter a whole number$/);
    }
  });

  it("reads plain numbers, with or without a leading digit", () => {
    for (const quantity of ["ratio", "variation", "tailWeight"] as const) {
      expect(readQuantity(quantity, "1.5", "in")).toBe(1.5);
      expect(readQuantity(quantity, ".5", "in")).toBe(0.5);
      expect(readQuantity(quantity, "2.", "in")).toBe(2);
      expect(() => readQuantity(quantity, "-1", "in")).toThrow(/^enter a number such as 1.25$/);
    }
  });
});

describe("showQuantity", () => {
  it("shows each quantity as the fields show it", () => {
    for (const quantity of LENGTHS) {
      expect(showQuantity(quantity, 38.1, "in")).toBe("1 1⁄2″");
      expect(showQuantity(quantity, 19, "mm")).toBe("19 mm");
    }
    expect(showQuantity("slope", 7, "in")).toBe("1:7");
    expect(showQuantity("tails", 4, "in")).toBe("4");
    expect(showQuantity("seed", 42, "mm")).toBe("42");
    for (const quantity of ["ratio", "variation", "tailWeight"] as const) {
      expect(showQuantity(quantity, 1.25, "in")).toBe("1.25");
    }
  });
});
