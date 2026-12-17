import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { settle } from "../../../src/core/design/design";
import { extraViews } from "../../../src/core/drawing/extraViews";
import type { ExtraViews } from "../../../src/core/drawing/extraViews";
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
  return extraViews(settled, frame, jointSections(settled, frame, layout), placed(design), -100);
}

function us(face: ReadonlyArray<Point2> | undefined): ReadonlyArray<number> {
  return (face ?? []).map(([u]) => u);
}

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

  it("draws a mitered end's 45° line through both boards, and hatches its miters", () => {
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
    const miters = result.hatched.filter(
      (face) => face.length === 4 && face[0]?.[1] === 5.5 * CONFIG.inch,
    );
    expect(miters.map(us)).toEqual([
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
    expect(result.titles[0]?.position[0]).toBe(-100);
    expect(result.titles[0]?.anchor).toBe("start");
    expect(result.tails).toHaveLength(2);
    expect(result.pins).toHaveLength(2);
    expect(result.hidden).toHaveLength(2);
    expect(result.hatched).toEqual([]);
  });

  it("titles a raised top end right above it, leaving every other title in place", () => {
    const design = makeDesign({
      joint: secretJoint(),
      layout: { type: "even" },
      width: 4,
      pinThickness: 2,
    });
    const { raised, spacing } = placed(design);
    const { tails, pins, titles } = views(design);
    const top = Math.max(...[tails[0], pins[0]].flatMap((face) => (face ?? []).map(([, v]) => v)));
    const width = 4 * CONFIG.inch;
    expect(top).toBeCloseTo(width + raised, 9);
    const heights = new Map(titles.map(({ text, position }) => [text, position[1]]));
    expect(heights.get("Top end")).toBeCloseTo(top + 2 * spacing, 9);
    expect(heights.get("Tail board, inside face")).toBe(width + 2 * spacing);
    expect(heights.get("Bottom end")).toBe(-spacing);
    expect(heights.get("Rebated ends")).toBeCloseTo(width + spacing, 9);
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
