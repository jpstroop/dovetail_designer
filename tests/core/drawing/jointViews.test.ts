import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { settle } from "../../../src/core/design/design";
import { extraViews } from "../../../src/core/drawing/jointViews";
import type { ExtraViews } from "../../../src/core/drawing/jointViews";
import { faceOf } from "../../../src/core/drawing/jointViews";
import { jointViewNames } from "../../../src/core/drawing/jointViews";
import { rectangle } from "../../../src/core/drawing/jointViews";
import { viewPlacement } from "../../../src/core/drawing/jointViews";
import type { Design } from "../../../src/core/design/design";
import type { Point2 } from "../../../src/core/geometry/point";
import { CONFIG } from "../../../src/core/config";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { placed } from "../../support/placed";
import { secretJoint } from "../../support/makeDesign";
import { jointSections } from "../../../src/core/joint/jointSections";

function views(design: Design): ExtraViews {
  const settled = settle(design);
  const { frame, layout } = fittedOf(design);
  return extraViews(settled, frame, jointSections(settled, frame, layout), placed(design));
}

function us(face: ReadonlyArray<Point2> | undefined): ReadonlyArray<number> {
  return (face ?? []).map(([u]) => u);
}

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
    expect(viewPlacement(settle(makeDesign()))).toBeUndefined();
  });

  it("places the end views right of the face without the pin board's end", () => {
    const placement = placed(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const beside = placed(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(placement.shift).toBe(0);
    expect(placement.edge).toBeCloseTo(beside.edge - beside.shift, 9);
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

describe("faceOf", () => {
  it("turns a section's depth into the drawing's u, leftward", () => {
    expect(faceOf([[2, 3]])).toEqual([[-2, 3]]);
  });
});

describe("rectangle", () => {
  it("outlines the ranges counterclockwise from the low corner", () => {
    expect(rectangle([0, 1], [2, 3])).toEqual([
      [0, 2],
      [1, 2],
      [1, 3],
      [0, 3],
    ]);
  });
});

describe("extraViews", () => {
  it("draws butt ends with the pin board across the corner and nothing mitered at the ends", () => {
    const design = makeDesign({ joint: { type: "mitered_half_blind" } });
    const { edge, stub } = placed(design);
    const result = views(design);
    const pin = 0.75 * CONFIG.inch;
    expect(result.tails).toHaveLength(2);
    expect(us(result.tails[0])).toEqual([
      edge - pin,
      edge - pin,
      edge - pin - stub,
      edge - pin - stub,
    ]);
    expect(us(result.pins.at(-2))).toEqual([edge, edge, edge - pin, edge - pin]);
    const { layout } = fittedOf(design);
    expect(result.hatched).toHaveLength(layout.tails.length);
  });

  it("draws a mitered end's 45° line through both boards, and hatches its bands", () => {
    const design = makeDesign({
      joint: { type: "mitered_half_blind", top: inches(0.5), topStyle: "half_pin" },
    });
    const { shift, edge } = placed(design);
    const result = views(design);
    const pin = 0.75 * CONFIG.inch;
    const top = result.tails[0];
    expect(top?.[0]?.[0]).toBe(edge);
    expect(top?.[1]?.[0]).toBeCloseTo(edge - pin, 9);
    expect(top?.[1]?.[1]).toBeCloseTo((top?.[0]?.[1] ?? 0) + 0.75 * CONFIG.inch, 9);
    expect(us(result.tails[1])[0]).toBeCloseTo(edge - pin, 9);
    const bands = result.hatched.filter(
      (face) => face.length === 4 && face[0]?.[1] === 5.5 * CONFIG.inch,
    );
    expect(bands.map(us)).toEqual([
      [-pin, 0, 0, -pin],
      [shift - pin, shift, shift, shift - pin],
    ]);
  });

  it("draws the pins on the pin board's end, beside the face", () => {
    const design = makeDesign({
      joint: {
        type: "mitered_half_blind",
        top: inches(0.5),
        topStyle: "half_tail",
        bottom: inches(0.5),
        bottomStyle: "half_tail",
      },
    });
    const { shift } = placed(design);
    const result = views(design);
    const pinFaces = result.pins.slice(0, fittedOf(design).layout.pins.length);
    for (const face of pinFaces) {
      for (const u of us(face)) {
        expect(u).toBeGreaterThanOrEqual(shift - 0.75 * CONFIG.inch - 1e-9);
        expect(u).toBeLessThanOrEqual(shift + 1e-9);
      }
    }
    expect(us(result.tails[1])[0]).toBe(us(result.pins.at(-1))[0]);
  });

  it("titles a half-blind joint's face and ends, dashing the tails behind each end pin", () => {
    const result = views(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    expect(result.titles.map(({ text }) => text)).toEqual([
      "Tail board, outside face",
      "Top end",
      "Bottom end",
    ]);
    expect(result.tails).toHaveLength(2);
    expect(result.pins).toHaveLength(2);
    expect(result.hidden).toHaveLength(2);
    expect(result.hatched).toEqual([]);
  });

  it("draws a mitered joint's pin board end with its sockets open and its miters hatched", () => {
    const design = makeDesign({ joint: { type: "mitered", bottom: inches(0.5) } });
    const { shift } = placed(design);
    const { layout } = fittedOf(design);
    const result = views(design);
    expect(result.titles.map(({ text }) => text)).toContain("Pin board, end");
    expect(result.pins).toHaveLength(layout.pins.length + 1 + 2);
    expect(result.hatched.map(us)).toEqual([
      [-0.75 * CONFIG.inch, 0, 0, -0.75 * CONFIG.inch],
      [shift - 0.75 * CONFIG.inch, shift, shift, shift - 0.75 * CONFIG.inch],
    ]);
    expect(result.hidden).toHaveLength(1);
  });

  it("draws a secret mitered joint's ends mitered, its rebated ends, and hatches its miters", () => {
    const result = views(makeDesign({ joint: secretJoint() }));
    expect(result.titles.map(({ text }) => text)).toEqual([
      "Tail board, inside face",
      "Top end",
      "Bottom end",
      "Rebated ends",
    ]);
    expect(result.tails).toHaveLength(3);
    expect(result.pins).toHaveLength(3);
    expect(result.hidden).toEqual([]);
    expect(result.hatched).toHaveLength(2);
    expect(result.hatched[0]?.[0]).toEqual([-0.75 * CONFIG.inch, 0]);
    expect(result.hatched[0]?.[3]).toEqual([-0.1875 * CONFIG.inch, 0]);
  });
});
