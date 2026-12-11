import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import type { JointSections } from "../../../src/core/joint/jointSections";
import { jointSections } from "../../../src/core/joint/jointSections";
import { tailFlare } from "../../../src/core/joint/jointSections";
import { fittedOf } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { CONFIG } from "../../../src/core/config";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

function sections(design: Design): JointSections {
  const { frame, layout } = fittedOf(design);
  return jointSections(settle(design), frame, layout);
}

function nearestY(section: ReadonlyArray<readonly [number, number]>): number {
  return Math.min(...section.map(([y]) => y));
}

describe("jointSections", () => {
  it("has a section for each pin and tail of a through joint", () => {
    const { pins, lap, tails, miters } = sections(makeDesign());
    expect(pins).toHaveLength(5);
    expect(tails).toHaveLength(4);
    expect(lap).toBeUndefined();
    expect(miters).toEqual([]);
    expect(pins[0]?.[0]).toEqual([0.75 * CONFIG.inch, 0]);
    expect(pins[0]?.[3]).toEqual([0, 0]);
  });

  it("adds a half-blind joint's lap", () => {
    const result = sections(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const lap = 0.25 * CONFIG.inch;
    expect(result.lap).toEqual([
      [0, 0],
      [lap, 0],
      [lap, 6 * CONFIG.inch],
      [0, 6 * CONFIG.inch],
    ]);
    for (const tail of result.tails) {
      expect(nearestY(tail)).toBeCloseTo(lap, 9);
    }
  });

  it("reaches proud tails past the pin board", () => {
    for (const tail of sections(makeDesign({ proud: 0.0625 })).tails) {
      expect(nearestY(tail)).toBeCloseTo(-0.0625 * CONFIG.inch, 9);
    }
  });

  it("outlines a secret mitered joint's plain miters like tails, between the laps", () => {
    const result = sections(makeDesign({ joint: secretJoint(0.25) }));
    const lap = 0.25 * CONFIG.inch;
    expect(result.lap?.[1]).toEqual([lap, 0]);
    expect(result.plainMiters).toHaveLength(2);
    expect(result.tails).toHaveLength(4);
    expect(result.pins).toHaveLength(5);
    expect(result.plainMiters[0]?.[0]).toEqual([0.75 * CONFIG.inch, 0]);
    expect(result.plainMiters[0]?.[1]?.[1]).toBeCloseTo(0.35 * CONFIG.inch, 9);
    expect(result.plainMiters[0]?.[3]).toEqual([lap, 0]);
    expect(result.plainMiters[1]?.[0]?.[1]).toBeCloseTo(5.65 * CONFIG.inch, 9);
    expect(result.plainMiters[1]?.[2]).toEqual([lap, 6 * CONFIG.inch]);
    for (const tail of [...result.tails, ...result.plainMiters]) {
      expect(nearestY(tail)).toBeCloseTo(lap, 9);
    }
    for (const pin of result.pins) {
      expect(nearestY(pin)).toBeCloseTo(lap, 9);
    }
    expect(result.miters).toEqual([]);
  });

  it("lists the mitered joint's miters", () => {
    const joint: Joint = { type: "mitered", top: inches(0.5), bottom: inches(0.25) };
    expect(sections(makeDesign({ joint })).miters).toEqual([
      [0, 0.25 * CONFIG.inch],
      [5.5 * CONFIG.inch, 6 * CONFIG.inch],
    ]);
  });

  it("widens the tails steadily from the baseline", () => {
    const design = makeDesign({ proud: 0.0625 });
    const { frame, layout } = fittedOf(design);
    const settled = settle(design);
    expect(tailFlare(settled, frame, layout, inches(0.75))).toBe(0);
    expect(tailFlare(settled, frame, layout, 0)).toBeCloseTo(layout.inset, 12);
  });

  it("keeps a half tail's outer side square to the miter, proud included", () => {
    const design = makeDesign({ joint: halfTailJoint(), proud: 0.0625 });
    const { frame, layout } = fittedOf(design);
    const settled = settle(design);
    const { tails, miters } = jointSections(settled, frame, layout);
    const flare = tailFlare(settled, frame, layout, -inches(0.0625));
    const bottom = layout.tails[0];
    const top = layout.tails.at(-1);
    expect(tails[0]).toEqual([
      [inches(0.75), inches(0.75)],
      [inches(0.75), bottom?.high],
      [-inches(0.0625), (bottom?.high ?? 0) + flare],
      [-inches(0.0625), inches(0.75)],
    ]);
    expect(tails.at(-1)?.[2]).toEqual([-inches(0.0625), frame.spanEnd]);
    expect(tails.at(-1)?.[3]).toEqual([-inches(0.0625), (top?.low ?? 0) - flare]);
    expect(miters).toEqual([
      [0, frame.spanStart],
      [frame.spanEnd, inches(6)],
    ]);
  });
});
