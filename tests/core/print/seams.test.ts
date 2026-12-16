import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { CutGuide } from "../../../src/core/print/seamCost";
import { placeSeams } from "../../../src/core/print/seams";

const { overlap, seamClearance } = CONFIG.print;
const PAGE = 200;
const STEP = PAGE - overlap;
const FULL = PAGE - overlap / 2;

function guideOf(parts: Partial<CutGuide>): CutGuide {
  const joint = parts.joint ?? [0, 1];
  return { joint, marked: joint, tails: [], views: [], texts: [], ...parts };
}

describe("placeSeams", () => {
  it("has no seams on one page", () => {
    expect(placeSeams(0, PAGE, PAGE, guideOf({}))).toEqual([]);
  });

  it("fills every page but the last when nothing is in the way", () => {
    expect(placeSeams(10, 450, PAGE, guideOf({ joint: [10, 11] }))).toEqual([
      10 + FULL,
      10 + FULL + STEP,
    ]);
  });

  it("moves a seam back, clear of the joint", () => {
    const [seam] = placeSeams(0, 300, PAGE, guideOf({ joint: [180, 260] }));
    expect(seam).toBeCloseTo(180 - seamClearance, 3);
  });

  it("keeps a joint whole that has no room to be clear of the seam", () => {
    const [seam = 0] = placeSeams(0, 300, PAGE, guideOf({ joint: [105, 290] }));
    expect(seam - overlap / 2).toBeLessThanOrEqual(105);
  });

  it("gives up the dimensions, not the joint, when both can't be whole", () => {
    const [seam = 0] = placeSeams(0, 300, PAGE, guideOf({ joint: [160, 260], marked: [60, 270] }));
    expect(seam).toBeLessThanOrEqual(160 - seamClearance);
  });

  it("cuts a joint too wide for a page through the middle of a pin", () => {
    const tails = [
      [10, 150],
      [160, 230],
      [236, 290],
    ] as const;
    const [seam] = placeSeams(0, 300, PAGE, guideOf({ joint: [0, 300], tails }));
    expect(seam).toBeCloseTo(155, 3);
  });

  it("cuts through the middle of a tail when no pin is in reach", () => {
    const [seam] = placeSeams(0, 300, PAGE, guideOf({ joint: [0, 300], tails: [[20, 280]] }));
    expect(seam).toBeCloseTo(150, 3);
  });

  it("cuts a joint twice when that keeps both cuts between tails", () => {
    const tails = [
      [5, 130],
      [140, 270],
      [280, 355],
    ] as const;
    const seams = placeSeams(0, 440, PAGE, guideOf({ joint: [0, 360], tails }));
    expect(seams[0]).toBeCloseTo(135, 3);
    expect(seams[1]).toBeCloseTo(275, 3);
  });

  it("keeps a view and a line of text whole", () => {
    const view = placeSeams(0, 300, PAGE, guideOf({ views: [[170, 250]] }));
    expect(view[0]).toBeCloseTo(170 - seamClearance, 3);
    const text = placeSeams(0, 300, PAGE, guideOf({ texts: [[150, 240]] }));
    expect(text[0]).toBeCloseTo(150 - seamClearance, 3);
  });

  it("keeps a view whole rather than a line of text when both can't be", () => {
    const guide = guideOf({ views: [[120, 290]], texts: [[60, 160]] });
    const [seam = Infinity] = placeSeams(0, 300, PAGE, guide);
    expect(seam - overlap / 2).toBeLessThanOrEqual(120);
  });

  it("moves earlier seams back with a later one, so no page is too long", () => {
    const seams = placeSeams(0, 400, PAGE, guideOf({ joint: [300, 390] }));
    expect(seams[1]).toBeCloseTo(300 - seamClearance, 3);
    expect(seams[0]).toBeCloseTo(FULL, 3);
    const early = placeSeams(0, 400, PAGE, guideOf({ views: [[130, 250]], joint: [300, 390] }));
    expect(early[0]).toBeCloseTo(130 - seamClearance, 3);
    expect((early[1] ?? Infinity) - (early[0] ?? 0)).toBeLessThanOrEqual(STEP);
  });

  it("keeps seams at least the overlap apart", () => {
    const length = 2 * STEP + overlap + 1;
    const seams = placeSeams(0, length, PAGE, guideOf({ joint: [FULL + 5, length] }));
    expect(seams).toHaveLength(2);
    expect((seams[1] ?? 0) - (seams[0] ?? 0)).toBeGreaterThanOrEqual(overlap - 1e-3);
    expect((seams[1] ?? Infinity) - overlap / 2).toBeLessThanOrEqual(FULL + 5);
  });
});
