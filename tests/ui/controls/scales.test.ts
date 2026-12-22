import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { scaleOf } from "../../../src/ui/controls/scales";
import { SLIDERS } from "../../../src/ui/controls/sliders";

describe("scaleOf", () => {
  it("shows, reads and slides a length in inches", () => {
    const scale = scaleOf("width", "in");
    expect(scale.range).toBe(SLIDERS.width.in);
    expect(scale.format(38.1)).toBe('1 1/2"');
    expect(scale.parse("1-1/2")).toBeCloseTo(38.1);
    expect(scale.toSlider(38.1)).toBeCloseTo(1.5);
    expect(scale.fromSlider(1.5)).toBeCloseTo(38.1);
    expect(() => scale.parse("wide")).toThrow(/cannot read "wide" as a length/);
  });

  it("shows, reads and slides a length in millimeters", () => {
    const scale = scaleOf("pinWidth", "mm");
    expect(scale.range).toBe(SLIDERS.pinWidth.mm);
    expect(scale.format(19)).toBe("19 mm");
    expect(scale.parse("19")).toBe(19);
    expect(scale.toSlider(19)).toBe(19);
    expect(scale.fromSlider(19)).toBe(19);
  });

  it("slides a count, a plain number and the slope as they are", () => {
    const tails = scaleOf("tails", "mm");
    expect(tails.range).toBe(SLIDERS.tails);
    expect(tails.format(4)).toBe("4");
    expect(tails.parse(" 12 ")).toBe(12);
    expect(tails.toSlider(3)).toBe(3);
    expect(tails.fromSlider(3)).toBe(3);
    expect(() => tails.parse("2.5")).toThrow(/enter a whole number/);
    expect(scaleOf("ratio", "in").parse(".5")).toBe(0.5);
    const slope = scaleOf("slope", "in");
    expect(slope.range).toBe(SLIDERS.slope);
    expect(slope.format(7)).toBe("1:7");
    expect(slope.parse("1:6.5")).toBe(6.5);
  });
});
