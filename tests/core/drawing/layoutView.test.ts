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

function view(design: Design): LayoutView {
  const settled = settle(design);
  const { frame, layout } = fitted(design);
  return layoutView(settled, jointSections(settled, frame, layout));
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
    expect(result.tailColor).toBe(SPECIES["maple"]?.color);
    expect(result.pinColor).toBe(SPECIES["walnut"]?.color);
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
});
