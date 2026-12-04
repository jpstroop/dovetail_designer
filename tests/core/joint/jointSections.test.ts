import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import type { JointSections } from "../../../src/core/joint/jointSections";
import { jointSections } from "../../../src/core/joint/jointSections";
import { tailFlare } from "../../../src/core/joint/jointSections";
import { fitted } from "../../makeDesign";
import { INCH } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";

function sections(design: Design): JointSections {
  const { frame, layout } = fitted(design);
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
    expect(pins[0]?.[0]).toEqual([0.75 * INCH, 0]);
    expect(pins[0]?.[3]).toEqual([0, 0]);
  });

  it("adds a half-blind joint's lap", () => {
    const result = sections(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    const lap = 0.25 * INCH;
    expect(result.lap).toEqual([
      [0, 0],
      [lap, 0],
      [lap, 6 * INCH],
      [0, 6 * INCH],
    ]);
    for (const tail of result.tails) expect(nearestY(tail)).toBeCloseTo(lap, 9);
  });

  it("reaches proud tails past the pin board", () => {
    for (const tail of sections(makeDesign({ proud: 0.0625 })).tails) {
      expect(nearestY(tail)).toBeCloseTo(-0.0625 * INCH, 9);
    }
  });

  it("lists the mitered bands", () => {
    const joint: Joint = { type: "mitered", top: inches(0.5), bottom: inches(0.25) };
    expect(sections(makeDesign({ joint })).miters).toEqual([
      [0, 0.25 * INCH],
      [5.5 * INCH, 6 * INCH],
    ]);
  });

  it("widens the tails steadily from the baseline", () => {
    const design = makeDesign({ proud: 0.0625 });
    const { frame, layout } = fitted(design);
    const settled = settle(design);
    expect(tailFlare(settled, frame, layout, inches(0.75))).toBe(0);
    expect(tailFlare(settled, frame, layout, 0)).toBeCloseTo(layout.inset, 12);
  });
});
