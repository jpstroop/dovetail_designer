import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { countScale } from "../../../src/ui/controls/scales";
import { lengthScale } from "../../../src/ui/controls/scales";
import { numberScale } from "../../../src/ui/controls/scales";
import { slopeScale } from "../../../src/ui/controls/scales";
import { SLIDERS } from "../../../src/ui/controls/sliders";

describe("lengthScale", () => {
  it("shows, reads and slides inches", () => {
    const scale = lengthScale("in", SLIDERS.width);
    expect(scale.range).toBe(SLIDERS.width.in);
    expect(scale.format(38.1)).toBe("1 1⁄2″");
    expect(scale.parse("1-1/2")).toBeCloseTo(38.1);
    expect(scale.toSlider(38.1)).toBeCloseTo(1.5);
    expect(scale.fromSlider(1.5)).toBeCloseTo(38.1);
    expect(() => scale.parse("wide")).toThrow(/cannot read "wide" as a length/);
  });

  it("shows, reads and slides millimeters", () => {
    const scale = lengthScale("mm", SLIDERS.width);
    expect(scale.range).toBe(SLIDERS.width.mm);
    expect(scale.format(19)).toBe("19 mm");
    expect(scale.parse("19")).toBe(19);
    expect(scale.toSlider(19)).toBe(19);
    expect(scale.fromSlider(19)).toBe(19);
  });
});

describe("countScale", () => {
  it("takes only whole numbers", () => {
    const scale = countScale(SLIDERS.tails);
    expect(scale.format(4)).toBe("4");
    expect(scale.parse(" 12 ")).toBe(12);
    expect(scale.toSlider(3)).toBe(3);
    expect(scale.fromSlider(3)).toBe(3);
    expect(() => scale.parse("2.5")).toThrow(/enter a whole number/);
  });
});

describe("numberScale", () => {
  it("takes plain numbers", () => {
    const scale = numberScale(SLIDERS.ratio);
    expect(scale.format(1.25)).toBe("1.25");
    expect(scale.parse("1.5")).toBe(1.5);
    expect(scale.parse(".5")).toBe(0.5);
    expect(() => scale.parse("-1")).toThrow(/enter a number such as 1.25/);
  });
});

describe("slopeScale", () => {
  it("shows and reads 1:N", () => {
    const scale = slopeScale(SLIDERS.slope);
    expect(scale.format(7)).toBe("1:7");
    expect(scale.parse("1:6.5")).toBe(6.5);
    expect(() => scale.parse("7")).toThrow(/must look like "1:7"/);
  });
});
