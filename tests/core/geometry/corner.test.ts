import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { SPECIES } from "../../../src/core/boards/species";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { CornerBoard } from "../../../src/core/geometry/corner";
import type { Point3 } from "../../../src/core/geometry/point";
import type { Solid } from "../../../src/core/geometry/solid";
import type { Joint } from "../../../src/core/joint/joint";
import { edgesAt } from "../../../src/core/layout/pinLayout";
import { cornerOf } from "../../support/corners";
import { MITERED_HALF_BLIND } from "../../support/corners";
import { lowest } from "../../support/solids";
import { fittedOf } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { boardVolume } from "../../support/solids";
import { contains } from "../../support/solids";
import { volume } from "../../support/solids";

const JOINTS: ReadonlyArray<Joint> = [
  { type: "through" },
  { type: "half_blind", lap: inches(0.1875) },
  { type: "mitered", top: inches(0.5) },
  { type: "mitered", top: inches(0.5), bottom: inches(0.25) },
  halfTailJoint(true, false),
  halfTailJoint(false, true),
  halfTailJoint(),
];

/** How many of the corner's pieces hold each point sampled through the joint. */
function coverage(design: Design): ReadonlyArray<number> {
  const corner = cornerOf(design);
  const solids = [...corner.tailBoard.solids, ...corner.pinBoard.solids];
  const tail = settle(design).tailBoard.thickness;
  const pin = settle(design).pinBoard.thickness;
  const counts: Array<number> = [];
  for (let i = 0; i < 7; i += 1) {
    for (let j = 0; j < 9; j += 1) {
      for (let k = 0; k < 61; k += 1) {
        const point: Point3 = [
          ((i + 0.37) / 7) * tail,
          ((j + 0.37) / 9) * pin,
          ((k + 0.29) / 61) * design.width,
        ];
        counts.push(solids.filter((solid) => contains(solid, point)).length);
      }
    }
  }
  return counts;
}

const SECRET_MITERED: ReadonlyArray<Joint> = [secretJoint(), secretJoint(0.25)];

describe("buildCorner", () => {
  it.each([...JOINTS, ...MITERED_HALF_BLIND, ...SECRET_MITERED])(
    "fills the corner exactly for a $type joint",
    (joint) => {
      const design = makeDesign({ joint });
      const corner = cornerOf(design);
      const tail = settle(design).tailBoard.thickness;
      const pin = inches(0.75);
      const width = inches(6);
      const reach = CONFIG.extensionRatio * width;
      const expected = (tail * pin + tail * reach + pin * reach) * width;
      expect(boardVolume(corner.tailBoard) + boardVolume(corner.pinBoard)).toBeCloseTo(expected, 6);
    },
  );

  it.each([...JOINTS, ...MITERED_HALF_BLIND, ...SECRET_MITERED])(
    "puts every point of the joint in exactly one piece for a $type joint",
    (joint) => {
      expect(new Set(coverage(makeDesign({ joint })))).toEqual(new Set([1]));
    },
  );

  it("splits a mitered band diagonally between the boards", () => {
    const corner = cornerOf(makeDesign({ joint: { type: "mitered", bottom: inches(0.5) } }));
    const half = (inches(0.75) * inches(0.75) * inches(0.5)) / 2;
    const triangles = (board: CornerBoard): ReadonlyArray<Solid> =>
      board.solids.filter((solid) => solid.kind === "prism" && solid.outline.length === 3);
    expect(triangles(corner.pinBoard).map(volume)).toEqual([expect.closeTo(half, 6)]);
    expect(triangles(corner.tailBoard).map(volume)).toEqual([expect.closeTo(half, 6)]);
  });

  it.each<[Joint, number]>([
    [{ type: "through" }, -0.0625],
    [{ type: "half_blind", lap: inches(0.1875) }, 0.1875],
  ])("stands pins and tails proud of a $type joint", (joint, tailFront) => {
    const corner = cornerOf(makeDesign({ joint, proud: 0.0625, chamfer: 0 }));
    expect(lowest(corner.pinBoard, 0)).toBeCloseTo(-inches(0.0625), 9);
    expect(lowest(corner.tailBoard, 1)).toBeCloseTo(inches(tailFront), 9);
  });

  it.each(JOINTS)("chamfers the proud ends of a $type joint", (joint) => {
    const plain = cornerOf(makeDesign({ joint, proud: 0.125, chamfer: 0 }));
    const chamfered = cornerOf(makeDesign({ joint, proud: 0.125 }));
    const limit = inches(0.125) ** 2 * inches(12);
    const pairs: ReadonlyArray<readonly [CornerBoard, CornerBoard]> = [
      [plain.tailBoard, chamfered.tailBoard],
      [plain.pinBoard, chamfered.pinBoard],
    ];
    for (const [before, after] of pairs) {
      const removed = boardVolume(before) - boardVolume(after);
      expect(removed).toBeGreaterThanOrEqual(-1e-6);
      expect(removed).toBeLessThan(limit);
      expect(lowest(after, 0)).toBeCloseTo(lowest(before, 0), 9);
    }
    expect(boardVolume(plain.pinBoard)).toBeGreaterThan(boardVolume(chamfered.pinBoard));
  });

  it("squares a proud half tail's outer side to the miter and chamfers its end all around", () => {
    const design = makeDesign({ joint: halfTailJoint(), proud: 0.125 });
    const { layout } = fittedOf(design);
    const corner = cornerOf(design);
    const bevels = corner.tailBoard.solids.filter((solid) => solid.kind === "bevel");
    expect(bevels).toHaveLength(layout.tails.length);
    const chamfer = inches(1 / 16);
    const bottom = bevels[0];
    const top = bevels.at(-1);
    const zs = (points: ReadonlyArray<Point3>): ReadonlyArray<number> => points.map(([, , z]) => z);
    expect(bottom?.kind === "bevel" && Math.min(...zs(bottom.base))).toBeCloseTo(inches(0.75), 9);
    expect(bottom?.kind === "bevel" && Math.min(...zs(bottom.end))).toBeCloseTo(
      inches(0.75) + chamfer,
      9,
    );
    expect(top?.kind === "bevel" && Math.max(...zs(top.base))).toBeCloseTo(inches(5.25), 9);
    const pinMiters = corner.pinBoard.solids.filter(
      (solid) => solid.kind === "prism" && solid.outline.length === 3,
    );
    expect(pinMiters).toHaveLength(2);
  });

  it("chamfers a through pin's end on all four edges", () => {
    const design = makeDesign({ proud: 0.125 });
    const corner = cornerOf(design);
    const bevels = corner.pinBoard.solids.filter((solid) => solid.kind === "bevel");
    expect(bevels).toHaveLength(5);
    const chamfer = inches(1 / 16);
    const first = bevels[0];
    expect(first?.kind === "bevel" && first.end.every(([x]) => x === -inches(0.125))).toBe(true);
    expect(
      first?.kind === "bevel" && first.base.every(([x]) => x === -inches(0.125) + chamfer),
    ).toBe(true);
    const tailBevels = corner.tailBoard.solids.filter((solid) => solid.kind === "bevel");
    expect(tailBevels).toHaveLength(4);
  });

  it("splits a half-blind lap at the pins and leaves the seams unchamfered", () => {
    const design = makeDesign({ joint: { type: "half_blind", lap: inches(0.1875) }, proud: 0.125 });
    const { layout } = fittedOf(design);
    const corner = cornerOf(design);
    const lap = inches(0.1875);
    const bevels = corner.pinBoard.solids.filter(
      (solid) => solid.kind === "bevel" && solid.base.every(([, y]) => y <= lap + 1e-9),
    );
    expect(bevels).toHaveLength(2 * layout.pins.length - 1);
    const narrow = layout.pins.map((pin) => edgesAt(pin, layout.inset));
    const under = bevels[2];
    const [low, high] = narrow[1] ?? [0, 0];
    expect(under?.kind === "bevel" && under.end.map(([, , z]) => z)).toEqual([
      low,
      low,
      high,
      high,
    ]);
    expect(under?.kind === "bevel" && under.end.map(([, y]) => y)).toEqual([
      expect.closeTo(inches(1 / 16), 9),
      lap,
      lap,
      expect.closeTo(inches(1 / 16), 9),
    ]);
    expect(corner.tailBoard.solids.some((solid) => solid.kind === "bevel")).toBe(false);
  });

  it("colors the boards by species", () => {
    const corner = cornerOf(makeDesign());
    expect(corner.tailBoard.color).toBe(SPECIES["ash"]?.color);
    expect(corner.pinBoard.color).toBe(SPECIES["walnut"]?.color);
    expect(cornerOf(makeDesign({ species: "cherry" })).tailBoard.color).toBe(
      SPECIES["cherry"]?.color,
    );
  });

  it("takes the tail board apart by a quarter of the width", () => {
    expect(cornerOf(makeDesign()).explode).toEqual([-inches(1.5), 0, 0]);
  });
});
