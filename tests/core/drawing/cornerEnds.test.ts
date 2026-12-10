import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { CornerEnds } from "../../../src/core/drawing/cornerEnds";
import { cornerEnds } from "../../../src/core/drawing/cornerEnds";
import type { ViewPlacement } from "../../../src/core/drawing/jointViews";
import { viewPlacement } from "../../../src/core/drawing/jointViews";
import { INCH } from "../../makeDesign";
import { fitted } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";
import { secretJoint } from "../../makeDesign";

const PIN = 0.75 * INCH;
const TAIL = 0.5 * INCH;

function placed(design: Design): ViewPlacement {
  const placement = viewPlacement(settle(design));
  if (placement === undefined) {
    throw new Error("No views beside the main one.");
  }
  return placement;
}

function ends(design: Design, withRebated = false): CornerEnds {
  return cornerEnds(settle(design), fitted(design).frame, placed(design), withRebated);
}

describe("cornerEnds", () => {
  it("butts the tail board on the pin board at an end pin, dashing the tail behind to the lap", () => {
    const design = makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } });
    const { edge, stub } = placed(design);
    const { above, below, rebated } = ends(design);
    const top = 6 * INCH - (TAIL + stub);
    expect(above.pin).toEqual([
      [edge, top],
      [edge, 6 * INCH],
      [edge - PIN, 6 * INCH],
      [edge - PIN, top],
    ]);
    expect(above.tail[0]).toEqual([edge - PIN, top]);
    expect(above.hidden).toEqual([
      [
        [edge - 0.25 * INCH, top],
        [edge - 0.25 * INCH, top + TAIL],
        [edge - PIN, top + TAIL],
      ],
    ]);
    expect(below.hidden[0]?.[0]).toEqual([edge - 0.25 * INCH, TAIL + stub]);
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
    const lap = 0.1875 * INCH;
    expect(both?.pin[0]).toEqual(at);
    expect(both?.pin[4]).toEqual([at[0] - lap, at[1] + lap]);
    expect(both?.tail[0]).toEqual([at[0] - apart, at[1] - apart]);
    expect(both?.tail[1]).toEqual([at[0] - apart - lap, at[1] - apart + lap]);
    expect(both?.hidden).toEqual([]);
  });
});
