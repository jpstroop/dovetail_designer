import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { JointPieces } from "../../../src/core/geometry/cornerPieces";
import { acrossWidth } from "../../../src/core/geometry/cornerPieces";
import { jointPieces } from "../../../src/core/geometry/cornerPieces";
import { jointSections } from "../../../src/core/joint/jointSections";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

function piecesOf(design: Design): JointPieces {
  const settled = settle(design);
  const fitted = fittedOf(design);
  return jointPieces(settled, fitted, jointSections(settled, fitted.frame, fitted.layout));
}

describe("acrossWidth", () => {
  it("lifts the outline to the start of the span and sweeps it to the end", () => {
    expect(
      acrossWidth(
        [
          [0, 0],
          [1, 0],
          [1, 2],
        ],
        [3, 7],
      ),
    ).toEqual({
      kind: "prism",
      outline: [
        [0, 0, 3],
        [1, 0, 3],
        [1, 2, 3],
      ],
      extrusion: [0, 0, 4],
    });
  });
});

describe("jointPieces", () => {
  it("makes one piece for each tail and pin of a plain through joint", () => {
    const design = makeDesign();
    const { layout } = fittedOf(design);
    const pieces = piecesOf(design);
    expect(pieces.tail).toHaveLength(layout.tails.length);
    expect(pieces.pin).toHaveLength(layout.pins.length);
  });

  it("chamfers each proud pin's end as a piece of its own", () => {
    const design = makeDesign({ proud: 0.0625 });
    const { layout } = fittedOf(design);
    const pin = piecesOf(design).pin;
    expect(pin).toHaveLength(2 * layout.pins.length);
    expect(pin.filter((piece) => piece.kind === "bevel")).toHaveLength(layout.pins.length);
  });

  it("keeps a half-blind joint's lap whole across the width, beside its pins", () => {
    const design = makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } });
    const { layout } = fittedOf(design);
    const { pin } = piecesOf(design);
    expect(pin).toHaveLength(layout.pins.length + 1);
    const lap = pin.at(-1);
    const zs = lap?.kind === "prism" ? lap.outline.map(([, , z]) => z) : [];
    expect([Math.min(...zs), Math.max(...zs)]).toEqual([0, design.width]);
  });

  it("starts each board of a secret mitered joint with its lap across the width", () => {
    const design = makeDesign({ joint: secretJoint() });
    const { tail, pin } = piecesOf(design);
    for (const lap of [tail[0], pin[0]]) {
      expect(lap?.kind === "prism" ? lap.extrusion : undefined).toEqual([0, 0, design.width]);
    }
  });
});
