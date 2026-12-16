import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { CutGuide } from "../../../src/core/print/seamCost";
import { costAt } from "../../../src/core/print/seamCost";
import { pinsAndTails } from "../../../src/core/print/seamCost";
import { plus } from "../../../src/core/print/seamCost";
import { worse } from "../../../src/core/print/seamCost";

const { overlap, seamClearance } = CONFIG.print;

const guide: CutGuide = {
  joint: [100, 200],
  marked: [90, 220],
  tails: [
    [110, 140],
    [150, 190],
  ],
  views: [[300, 340]],
  texts: [[0, 80]],
};
const pieces = pinsAndTails(guide.joint, guide.tails);

describe("pinsAndTails", () => {
  it("fills between the tails with pins, out to the joint's ends", () => {
    expect(pieces).toEqual([
      [100, 110],
      [110, 140],
      [140, 150],
      [150, 190],
      [190, 200],
    ]);
  });

  it("has none without tails", () => {
    expect(pinsAndTails(guide.joint, [])).toEqual([]);
  });
});

describe("costAt", () => {
  it("cuts a part only when neither page holds it whole", () => {
    const edge = 200 - overlap / 2;
    expect(costAt(guide, pieces, edge, 0)).toMatchObject({ jointCut: 0, markedCut: 1 });
    expect(costAt(guide, pieces, edge - 1, 0)).toMatchObject({ jointCut: 1, markedCut: 1 });
    expect(costAt(guide, pieces, 320, 0)).toMatchObject({ viewsCut: 1, viewsCrossed: 1 });
    expect(costAt(guide, pieces, 40, 0)).toMatchObject({ textsCut: 1, textsCrossed: 1 });
  });

  it("crosses a part when the seam isn't clear of it", () => {
    const clear = 100 - seamClearance;
    expect(costAt(guide, pieces, clear, 0)).toMatchObject({ jointCrossed: 0, markedCrossed: 1 });
    expect(costAt(guide, pieces, clear + 1, 0).jointCrossed).toBe(1);
  });

  it("measures from the middle of the pin or tail at the seam", () => {
    expect(costAt(guide, pieces, 145, 0)).toMatchObject({ tailsCrossed: 0, offMiddle: 0 });
    expect(costAt(guide, pieces, 148, 0)).toMatchObject({ tailsCrossed: 0, offMiddle: 9 });
    expect(costAt(guide, pieces, 168, 0)).toMatchObject({ tailsCrossed: 1, offMiddle: 4 });
    expect(costAt(guide, pieces, 250, 7)).toMatchObject({ offMiddle: 0, back: 7 });
  });
});

describe("worse", () => {
  const clear = costAt(guide, pieces, 260, 50);

  it("puts the joint before everything else", () => {
    const cutJoint = { ...clear, jointCut: 1, back: 0 };
    const cutRest = { ...clear, viewsCut: 9, textsCut: 9, back: 99 };
    expect(worse(cutJoint, cutRest)).toBe(true);
    expect(worse(cutRest, cutJoint)).toBe(false);
  });

  it("is never worse than the same", () => {
    expect(worse(clear, clear)).toBe(false);
  });
});

describe("plus", () => {
  it("adds every part of the cost", () => {
    const cost = costAt(guide, pieces, 165, 3);
    const twice = Object.entries(cost).map(([name, value]) => [name, 2 * value]);
    expect(Object.entries(plus(cost, cost))).toEqual(twice);
  });
});
