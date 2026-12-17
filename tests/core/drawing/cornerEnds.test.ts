import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { CornerEnds } from "../../../src/core/drawing/cornerEnds";
import { cornerEnds } from "../../../src/core/drawing/cornerEnds";
import { CONFIG } from "../../../src/core/config";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { placed } from "../../support/placed";
import { secretJoint } from "../../support/makeDesign";
import type { SliderRange } from "../../../src/ui/controls/sliders";
import { SLIDERS } from "../../../src/ui/controls/sliders";
import type { Joint } from "../../../src/core/joint/joint";
import { jointFrame } from "../../../src/core/joint/jointFrame";
import type { Units } from "../../../src/core/units/length";
import { millimetersPer } from "../../../src/core/units/length";
import type { Boards } from "../../../src/core/drawing/cornerEnds";

const PIN = 0.75 * CONFIG.inch;
const TAIL = 0.5 * CONFIG.inch;

function settings({ min, max, step }: SliderRange, per: number): ReadonlyArray<number> {
  const count = Math.round((max - min) / step) + 1;
  return Array.from({ length: count }, (_, at) => (min + at * step) * per);
}

function heights({ tail, pin, hidden }: Boards): readonly [number, number] {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const face of [tail, pin, ...hidden]) {
    for (const [, v] of face) {
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  return [low, high];
}

const JOINTS: Readonly<Record<Exclude<Joint["type"], "through">, Joint>> = {
  half_blind: { type: "half_blind", lap: 0.5 },
  mitered: { type: "mitered", top: 1 },
  mitered_half_blind: { type: "mitered_half_blind" },
  secret_mitered: { type: "secret_mitered", lap: 0.5 },
};

const UNIT_SYSTEMS: ReadonlyArray<Units> = ["in", "mm"];

const SWEEPS = Object.values(JOINTS).flatMap((joint) =>
  UNIT_SYSTEMS.map((units) => ({ name: joint.type, joint, units })),
);

function misplaced(joint: Joint, width: number, tail: number, pin: number): string | undefined {
  const design = makeDesign({
    joint,
    width: width / CONFIG.inch,
    tailThickness: tail / CONFIG.inch,
    pinThickness: pin / CONFIG.inch,
  });
  const settled = settle(design);
  const placement = placed(design);
  const { above, below } = cornerEnds(settled, jointFrame(settled), placement, false);
  const [topLow] = heights(above);
  const [bottomLow, bottomHigh] = heights(below);
  const gap = Math.max(
    width - 2 * (tail + placement.stub),
    CONFIG.views.endSpacings * placement.spacing,
  );
  const kept = Math.abs(bottomLow) < CONFIG.sameLength;
  const spaced = Math.abs(topLow - bottomHigh - gap) < CONFIG.sameLength;
  return kept && spaced ? undefined : `${width} wide, ${tail} and ${pin} thick`;
}

function ends(design: Design, withRebated = false): CornerEnds {
  return cornerEnds(settle(design), fittedOf(design).frame, placed(design), withRebated);
}

describe("cornerEnds", () => {
  it("butts the tail board on the pin board at an end pin, dashing the tail behind to the lap", () => {
    const design = makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } });
    const { edge, stub } = placed(design);
    const { above, below, rebated } = ends(design);
    const top = 6 * CONFIG.inch - (TAIL + stub);
    expect(above.pin).toEqual([
      [edge, top],
      [edge, 6 * CONFIG.inch],
      [edge - PIN, 6 * CONFIG.inch],
      [edge - PIN, top],
    ]);
    expect(above.tail[0]).toEqual([edge - PIN, top]);
    expect(above.hidden).toEqual([
      [
        [edge - 0.25 * CONFIG.inch, top],
        [edge - 0.25 * CONFIG.inch, top + TAIL],
        [edge - PIN, top + TAIL],
      ],
    ]);
    expect(below.hidden[0]?.[0]).toEqual([edge - 0.25 * CONFIG.inch, TAIL + stub]);
    expect(rebated).toEqual([]);
  });

  it("dashes only the tail board's inside face behind an end pin without a lap", () => {
    const design = makeDesign({ joint: { type: "mitered", bottom: inches(0.5) } });
    const { edge } = placed(design);
    const { above, below } = ends(design);
    expect(above.hidden[0]).toHaveLength(2);
    expect(above.hidden[0]?.[0]?.[0]).toBe(edge);
    expect(below.hidden).toEqual([]);
    expect(below.tail[1]?.[0]).toBeCloseTo(edge - PIN, 9);
  });

  it("butts a mitered half-blind joint's end with nothing dashed", () => {
    const { above, below } = ends(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(above.hidden).toEqual([]);
    expect(below.hidden).toEqual([]);
    expect(above.pin).toHaveLength(4);
  });

  it("miters both ends of a secret mitered joint and draws its rebated ends apart", () => {
    const design = makeDesign({ joint: secretJoint() });
    const { rebated: at, apart } = placed(design);
    const { above, rebated } = ends(design, true);
    expect(above.tail[1]?.[0]).toBeCloseTo((above.tail[0]?.[0] ?? 0) - PIN, 9);
    const [both] = rebated;
    const lap = 0.1875 * CONFIG.inch;
    expect(both?.pin[0]).toEqual(at);
    expect(both?.pin[4]).toEqual([at[0] - lap, at[1] + lap]);
    expect(both?.tail[0]).toEqual([at[0] - apart, at[1] - apart]);
    expect(both?.tail[1]).toEqual([at[0] - apart - lap, at[1] - apart + lap]);
    expect(both?.hidden).toEqual([]);
  });

  it.each(SWEEPS)(
    "keeps a gap between a $name joint's ends at every size the sliders allow in $units",
    ({ joint, units }) => {
      const per = millimetersPer(units);
      const widths = settings(SLIDERS.width[units], per);
      const thicknesses = settings(SLIDERS.thickness[units], per);
      const thinnest = Math.min(...thicknesses);
      const thickest = Math.max(...thicknesses);
      const problems = widths.flatMap((width) =>
        thicknesses.flatMap((thickness) =>
          (joint.type === "half_blind" ? [thinnest, thickness, thickest] : [thickness]).flatMap(
            (pin) => misplaced(joint, width, thickness, pin) ?? [],
          ),
        ),
      );
      expect(widths.at(-1)).toBeCloseTo(SLIDERS.width[units].max * per, 9);
      expect(thickest).toBeCloseTo(SLIDERS.thickness[units].max * per, 9);
      expect(problems).toEqual([]);
    },
  );
});
