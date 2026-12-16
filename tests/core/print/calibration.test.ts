import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Markup } from "../../../src/core/drawing/markup";
import { calibrationLength } from "../../../src/core/print/calibration";
import { calibrationMarkup } from "../../../src/core/print/calibration";
import { calibrationNote } from "../../../src/core/print/calibration";

function parts(bar: Markup, tag: string): ReadonlyArray<Markup> {
  return bar.content.filter((item): item is Markup => typeof item !== "string" && item.tag === tag);
}

describe("calibrationMarkup", () => {
  it("draws a 2″ bar in inches", () => {
    const bar = calibrationMarkup("in");
    expect(bar.attributes["aria-label"]).toBe("Calibration bar, 2 inches");
    expect(bar.attributes["width"]).toBe("2.2in");
    expect(parts(bar, "line")).toHaveLength(9);
    expect(parts(bar, "text").map(({ content }) => content)).toEqual([["0″"], ["1″"], ["2″"]]);
    expect(calibrationLength("in")).toBe("2″");
  });

  it("draws a 50 mm bar in millimeters", () => {
    const bar = calibrationMarkup("mm");
    expect(bar.attributes["aria-label"]).toBe("Calibration bar, 50 millimeters");
    expect(bar.attributes["width"]).toBe("55.08mm");
    expect(parts(bar, "line")).toHaveLength(11);
    expect(parts(bar, "text")).toHaveLength(6);
    expect(calibrationLength("mm")).toBe("50 mm");
  });

  it("makes the labeled ticks longer than the others", () => {
    const [first, second] = parts(calibrationMarkup("in"), "line");
    expect(Number(first?.attributes["y2"])).toBeGreaterThan(Number(second?.attributes["y2"]));
  });
});

describe("calibrationNote", () => {
  it("says what the bar should measure and how to print it at full size", () => {
    expect(calibrationNote("in")).toBe(
      "This bar should measure exactly 2″. If it doesn’t, print at 100% (“Actual size”), not " +
        "“Fit to page”.",
    );
    expect(calibrationNote("mm")).toMatch(/^This bar should measure exactly 50 mm\. /);
  });
});
