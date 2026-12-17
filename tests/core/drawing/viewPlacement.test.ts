import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { settle } from "../../../src/core/design/design";
import { usualFontSize } from "../../../src/core/drawing/dimensionPlan";
import { jointViewNames } from "../../../src/core/drawing/viewPlacement";
import { viewPlacement } from "../../../src/core/drawing/viewPlacement";
import { pinEndShift } from "../../../src/core/drawing/viewPlacement";
import { titleClear } from "../../../src/core/drawing/viewPlacement";
import { PIN_END_TITLE } from "../../../src/core/drawing/viewPlacement";
import { textWidth } from "../../../src/core/drawing/dimensionChain";
import { CONFIG } from "../../../src/core/config";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { placed } from "../../support/placed";
import { secretJoint } from "../../support/makeDesign";

const FONT_SIZE = usualFontSize(6 * CONFIG.inch);

describe("jointViewNames", () => {
  it("gives every joint but a through one its ends, and mitered ones the pin board's end", () => {
    expect(jointViewNames({ type: "mitered_half_blind" })).toEqual([
      "face",
      "pin_end",
      "top_end",
      "bottom_end",
    ]);
    expect(jointViewNames({ type: "through" })).toEqual(["face"]);
    expect(jointViewNames({ type: "half_blind", lap: inches(0.5) })).toEqual([
      "face",
      "top_end",
      "bottom_end",
    ]);
    expect(jointViewNames({ type: "mitered" })).toEqual(["face", "top_end", "bottom_end"]);
    expect(jointViewNames({ type: "mitered", bottom: inches(0.5) })).toEqual([
      "face",
      "pin_end",
      "top_end",
      "bottom_end",
    ]);
    expect(jointViewNames(secretJoint())).toEqual(["inside", "top_end", "bottom_end", "rebated"]);
  });
});

describe("viewPlacement", () => {
  it("places the pin board's end right of the face and the end views right of that", () => {
    const placement = placed(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(placement.shift).toBeGreaterThan(0.75 * CONFIG.inch);
    expect(placement.edge).toBeGreaterThan(placement.shift + 0.75 * CONFIG.inch);
    expect(placement.stub).toBeCloseTo(0.375 * CONFIG.inch, 9);
    expect(viewPlacement(settle(makeDesign()), 0, 0, FONT_SIZE)).toBeUndefined();
  });

  it("places the end views right of the face without the pin board's end", () => {
    const placement = placed(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const beside = placed(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(placement.shift).toBe(0);
    expect(placement.edge).toBeCloseTo(beside.edge - beside.shift, 9);
  });

  it("moves the pin board's end and every view right of it clear of the main view's marks", () => {
    const settled = settle(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const usual = viewPlacement(settled, 0, 0, FONT_SIZE);
    const moved = viewPlacement(settled, 30, 0, FONT_SIZE);
    expect(moved?.shift).toBeCloseTo((usual?.shift ?? Number.NaN) + 30, 9);
    expect(moved?.edge).toBeCloseTo((usual?.edge ?? Number.NaN) + 30, 9);
    const halfBlind = settle(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    expect(viewPlacement(halfBlind, 30, 0, FONT_SIZE)).toEqual(
      viewPlacement(halfBlind, 0, 0, FONT_SIZE),
    );
  });

  it("moves the column of end views right, clear of dimensions reaching past its usual place", () => {
    const settled = settle(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const spacing = FONT_SIZE * CONFIG.dimensions.columnSpacing;
    const usual = viewPlacement(settled, 0, 0, FONT_SIZE);
    const shift = usual?.shift ?? Number.NaN;
    expect(viewPlacement(settled, 0, shift + 4 * spacing, FONT_SIZE)).toEqual(usual);
    const far = viewPlacement(settled, 0, shift + 9 * spacing, FONT_SIZE);
    expect(far?.shift).toBe(usual?.shift);
    expect(far?.edge).toBeCloseTo((usual?.edge ?? Number.NaN) + 4 * spacing, 9);
  });

  it("shifts the pin board's end past the main view's marks, and nothing without that view", () => {
    const settled = settle(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(pinEndShift(settled, 30, FONT_SIZE)).toBe(
      viewPlacement(settled, 30, 0, FONT_SIZE)?.shift,
    );
    const halfBlind = settle(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    expect(pinEndShift(halfBlind, 30, FONT_SIZE)).toBe(0);
  });

  it("clears the pin board's end title of sizes reaching past the face beside it", () => {
    const settled = settle(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const pin = 0.75 * CONFIG.inch;
    const titleLeft = (reach: number): number =>
      pinEndShift(settled, titleClear(settled, reach, FONT_SIZE), FONT_SIZE) -
      pin / 2 -
      textWidth(PIN_END_TITLE, FONT_SIZE) / 2;
    expect(titleClear(settled, 0, FONT_SIZE)).toBe(0);
    expect(titleClear(settled, Number.NEGATIVE_INFINITY, FONT_SIZE)).toBe(0);
    expect(titleClear(settled, 30, FONT_SIZE)).toBeGreaterThan(0);
    expect(titleLeft(30)).toBeCloseTo(30 + FONT_SIZE * CONFIG.dimensions.outsideGap, 9);
  });

  it("spaces the views farther apart for larger text", () => {
    const settled = settle(makeDesign({ joint: { type: "mitered_half_blind" } }));
    const usual = viewPlacement(settled, 0, 0, FONT_SIZE);
    const enlarged = viewPlacement(settled, 0, 0, 2 * FONT_SIZE);
    const wider = FONT_SIZE * CONFIG.dimensions.columnSpacing;
    expect(enlarged?.spacing).toBeCloseTo(2 * wider, 9);
    expect(enlarged?.shift).toBeCloseTo(
      (usual?.shift ?? Number.NaN) + CONFIG.views.pinEndSpacings * wider,
      9,
    );
    expect(enlarged?.stub).toBe(usual?.stub);
  });

  it("raises the top end only where the boards leave too little room above the bottom end", () => {
    const joint = secretJoint();
    const crowded = placed(makeDesign({ joint, width: 4, pinThickness: 2 }));
    expect(crowded.raised).toBeCloseTo(2 * CONFIG.inch + crowded.spacing, 9);
    const touching = placed(makeDesign({ joint, width: 6, pinThickness: 2 }));
    expect(touching.raised).toBeCloseTo(touching.spacing, 9);
    expect(placed(makeDesign({ joint, width: 6.5, pinThickness: 2 })).raised).toBe(0);
    expect(placed(makeDesign({ joint })).raised).toBe(0);
  });

  it("leaves the pin board's end, the column and the rebated ends where they are", () => {
    const design = makeDesign({ joint: secretJoint(), width: 4, pinThickness: 2 });
    const { edge, rebated, apart, stub, spacing } = placed(design);
    const pin = 2 * CONFIG.inch;
    expect(edge).toBeCloseTo(CONFIG.views.columnSpacings * spacing + pin + stub, 9);
    expect(rebated[0]).toBeCloseTo(
      edge + CONFIG.views.rebatedSpacings * spacing + pin + stub + apart,
      9,
    );
    expect(rebated[1]).toBeCloseTo(4 * CONFIG.inch - pin - stub, 9);
  });

  it("puts the rebated ends in the middle of the column when they fit, else right of it", () => {
    const wide = placed(makeDesign({ joint: secretJoint() }));
    expect(wide.rebated[0]).toBeCloseTo(wide.edge + wide.apart, 9);
    expect(wide.rebated[1]).toBeGreaterThan(1.125 * CONFIG.inch);
    expect(wide.rebated[1]).toBeLessThan(3 * CONFIG.inch);
    const narrow = placed(makeDesign({ joint: secretJoint(), width: 3 }));
    expect(narrow.rebated[0]).toBeGreaterThan(narrow.edge + narrow.apart + 0.75 * CONFIG.inch);
    expect(narrow.rebated[1]).toBeCloseTo(3 * CONFIG.inch - 1.125 * CONFIG.inch, 9);
  });
});
