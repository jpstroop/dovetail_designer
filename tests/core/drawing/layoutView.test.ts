import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { SPECIES } from "../../../src/core/boards/species";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { LayoutView } from "../../../src/core/drawing/layoutView";
import { layoutView } from "../../../src/core/drawing/layoutView";
import { jointSections } from "../../../src/core/joint/jointSections";
import { fitted } from "../../makeDesign";
import { INCH } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";
import { secretJoint } from "../../makeDesign";

function view(design: Design): LayoutView {
  const settled = settle(design);
  const { frame, layout } = fitted(design);
  return layoutView(settled, frame, jointSections(settled, frame, layout));
}

describe("layoutView", () => {
  it("draws the tail board, its tails and the pins in their colors", () => {
    const result = view(makeDesign());
    expect(result.tails).toHaveLength(1 + 4);
    expect(result.pins).toHaveLength(5);
    expect(result.tails[0]).toEqual([
      [-0.75 * INCH - 0.35 * 6 * INCH, 0],
      [-0.75 * INCH, 0],
      [-0.75 * INCH, 6 * INCH],
      [-0.75 * INCH - 0.35 * 6 * INCH, 6 * INCH],
    ]);
    expect(result.pins[0]?.[0]).toEqual([-0.75 * INCH, 0]);
    expect(result.tailColor).toBe(SPECIES["ash"]?.color);
    expect(result.pinColor).toBe(SPECIES["walnut"]?.color);
  });

  it("draws a secret mitered joint inside the laps, its miters with the pin board", () => {
    const result = view(makeDesign({ joint: secretJoint() }));
    expect(result.hidden).toBe(true);
    expect(result.tails).toHaveLength(1 + 4);
    expect(result.pins).toHaveLength(5 + 2 + 1);
    expect(result.pins[5]?.[0]).toEqual([-0.75 * INCH, 0]);
    expect(result.pins[5]?.[1]?.[1]).toBeCloseTo(0.35 * INCH, 9);
    expect(result.pins[5]?.[3]).toEqual([-0.1875 * INCH, 0]);
    expect(result.pins.at(-1)?.[1]).toEqual([-0.1875 * INCH, 0]);
    expect(view(makeDesign()).hidden).toBe(false);
  });

  it("adds the lap to the pin board", () => {
    const result = view(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    expect(result.pins).toHaveLength(6);
    expect(result.pins.at(-1)?.[1]).toEqual([-0.25 * INCH, 0]);
  });

  it("adds the miter bands to the tail board", () => {
    const result = view(makeDesign({ joint: { type: "mitered", bottom: inches(0.5) } }));
    expect(result.tails[1]).toEqual([
      [-0.75 * INCH, 0],
      [0, 0],
      [0, 0.5 * INCH],
      [-0.75 * INCH, 0.5 * INCH],
    ]);
  });

  it("draws a mitered half-blind joint's pins and tails to the end of the board, with any miters", () => {
    const design = makeDesign({
      joint: { type: "mitered_half_blind", top: inches(0.5), topStyle: "half_tail" },
    });
    const { layout } = fitted(design);
    const drawn = view(design);
    expect(drawn.tails).toHaveLength(1 + 1 + layout.tails.length);
    expect(drawn.pins).toHaveLength(layout.pins.length);
    expect(drawn.tails[1]).toEqual([
      [-0.75 * INCH, 5.5 * INCH],
      [0, 5.5 * INCH],
      [0, 6 * INCH],
      [-0.75 * INCH, 6 * INCH],
    ]);
    expect(drawn.tails[2]?.map(([u]) => u)).toEqual([-0.75 * INCH, -0.75 * INCH, -0, -0]);
  });
});
