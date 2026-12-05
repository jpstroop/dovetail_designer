import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { SPECIES } from "../../../src/core/boards/species";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Corner } from "../../../src/core/geometry/corner";
import type { CornerBoard } from "../../../src/core/geometry/corner";
import { buildCorner } from "../../../src/core/geometry/corner";
import type { Point3 } from "../../../src/core/geometry/point";
import type { Solid } from "../../../src/core/geometry/solid";
import type { Wedge } from "../../../src/core/geometry/solid";
import type { Joint } from "../../../src/core/joint/joint";
import { jointSections } from "../../../src/core/joint/jointSections";
import { edgesAt } from "../../../src/core/layout/pinLayout";
import { fitted } from "../../makeDesign";
import { halfTailJoint } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";
import { secretJoint } from "../../makeDesign";

function build(design: Design): Corner {
  const settled = settle(design);
  const joint = fitted(design);
  return buildCorner(settled, joint, jointSections(settled, joint.frame, joint.layout));
}

function minus(a: Point3, b: Point3): Point3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Point3, b: Point3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function areaVector(points: ReadonlyArray<Point3>): Point3 {
  return points.reduce<Point3>(
    (sum, p, index) => {
      const q = points[(index + 1) % points.length] ?? p;
      return [
        sum[0] + (p[1] * q[2] - p[2] * q[1]) / 2,
        sum[1] + (p[2] * q[0] - p[0] * q[2]) / 2,
        sum[2] + (p[0] * q[1] - p[1] * q[0]) / 2,
      ];
    },
    [0, 0, 0],
  );
}

function area(points: ReadonlyArray<Point3>): number {
  return Math.hypot(...areaVector(points));
}

function wedgeVolume(solid: Wedge): number {
  const [b0, b1, b2, b3] = solid.base;
  const [r0, r1] = solid.ridge;
  const faces: ReadonlyArray<readonly [Point3, ...ReadonlyArray<Point3>]> = [
    solid.base,
    [b0, b1, r0],
    [b1, b2, r1, r0],
    [b2, b3, r1],
    [b3, b0, r0, r1],
  ];
  const points = [...solid.base, ...solid.ridge];
  const sum = points.reduce<Point3>(
    (total, p) => [total[0] + p[0], total[1] + p[1], total[2] + p[2]],
    [0, 0, 0],
  );
  const middle: Point3 = [sum[0] / 6, sum[1] / 6, sum[2] / 6];
  return faces.reduce(
    (total, face) => total + Math.abs(dot(areaVector(face), minus(face[0], middle))) / 3,
    0,
  );
}

function volume(solid: Solid): number {
  if (solid.kind === "prism") return Math.abs(dot(areaVector(solid.outline), solid.extrusion));
  if (solid.kind === "wedge") return wedgeVolume(solid);
  const normal = areaVector(solid.base);
  const length = Math.hypot(...normal);
  const unit: Point3 = [normal[0] / length, normal[1] / length, normal[2] / length];
  const height = Math.abs(dot(minus(solid.base[0] ?? [0, 0, 0], solid.end[0] ?? [0, 0, 0]), unit));
  const middle = solid.end.map((p, index): Point3 => {
    const q = solid.base[index] ?? p;
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  });
  return (height / 6) * (area(solid.end) + area(solid.base) + 4 * area(middle));
}

function boardVolume(board: CornerBoard): number {
  return board.solids.reduce((sum, solid) => sum + volume(solid), 0);
}

function lowest(board: CornerBoard, axis: 0 | 1 | 2): number {
  const points = board.solids.flatMap((solid) => {
    switch (solid.kind) {
      case "prism":
        return solid.outline;
      case "bevel":
        return [...solid.end, ...solid.base];
      case "wedge":
        return [...solid.base, ...solid.ridge];
    }
  });
  return Math.min(...points.map((point) => point[axis]));
}

const JOINTS: ReadonlyArray<Joint> = [
  { type: "through" },
  { type: "half_blind", lap: inches(0.1875) },
  { type: "mitered", top: inches(0.5) },
  { type: "mitered", top: inches(0.5), bottom: inches(0.25) },
  halfTailJoint(true, false),
  halfTailJoint(false, true),
  halfTailJoint(),
];

const MITERED_HALF_BLIND: ReadonlyArray<Joint> = [{ type: "mitered_half_blind" }];

const SECRET_MITERED: ReadonlyArray<Joint> = [secretJoint(), secretJoint(0.25)];

function points(solid: Solid): ReadonlyArray<Point3> {
  switch (solid.kind) {
    case "prism":
      return [...solid.outline, ...solid.outline.map((point) => plus(point, solid.extrusion))];
    case "bevel":
      return [...solid.end, ...solid.base];
    case "wedge":
      return [...solid.base, ...solid.ridge];
  }
}

function plus(a: Point3, b: Point3): Point3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function wedges(board: CornerBoard): ReadonlyArray<Wedge> {
  return board.solids.flatMap((solid) => (solid.kind === "wedge" ? [solid] : []));
}

describe("buildCorner", () => {
  it.each([...JOINTS, ...MITERED_HALF_BLIND, ...SECRET_MITERED])(
    "fills the corner exactly for a $type joint",
    (joint) => {
      const design = makeDesign({ joint });
      const corner = build(design);
      const tail = settle(design).tailBoard.thickness;
      const pin = inches(0.75);
      const width = inches(6);
      const reach = CONFIG.extensionRatio * width;
      const expected = (tail * pin + tail * reach + pin * reach) * width;
      expect(boardVolume(corner.tailBoard) + boardVolume(corner.pinBoard)).toBeCloseTo(expected, 6);
    },
  );

  it("splits a mitered band diagonally between the boards", () => {
    const corner = build(makeDesign({ joint: { type: "mitered", bottom: inches(0.5) } }));
    const half = (inches(0.75) * inches(0.75) * inches(0.5)) / 2;
    const triangles = (board: CornerBoard) =>
      board.solids.filter((solid) => solid.kind === "prism" && solid.outline.length === 3);
    expect(triangles(corner.pinBoard).map(volume)).toEqual([expect.closeTo(half, 6)]);
    expect(triangles(corner.tailBoard).map(volume)).toEqual([expect.closeTo(half, 6)]);
  });

  it.each<[Joint, number]>([
    [{ type: "through" }, -0.0625],
    [{ type: "half_blind", lap: inches(0.1875) }, 0.1875],
  ])("stands pins and tails proud of a $type joint", (joint, tailFront) => {
    const corner = build(makeDesign({ joint, proud: 0.0625, chamfer: 0 }));
    expect(lowest(corner.pinBoard, 0)).toBeCloseTo(-inches(0.0625), 9);
    expect(lowest(corner.tailBoard, 1)).toBeCloseTo(inches(tailFront), 9);
  });

  it.each(JOINTS)("chamfers the proud ends of a $type joint", (joint) => {
    const plain = build(makeDesign({ joint, proud: 0.125, chamfer: 0 }));
    const chamfered = build(makeDesign({ joint, proud: 0.125 }));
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
    const { layout } = fitted(design);
    const corner = build(design);
    const bevels = corner.tailBoard.solids.filter((solid) => solid.kind === "bevel");
    expect(bevels).toHaveLength(layout.tails.length);
    const chamfer = inches(1 / 16);
    const bottom = bevels[0];
    const top = bevels.at(-1);
    const zs = (points: ReadonlyArray<Point3>) => points.map(([, , z]) => z);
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
    const corner = build(design);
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
    const { layout } = fitted(design);
    const corner = build(design);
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

  it("cuts a mitered half-blind joint's tails and pins back to one miter along the corner", () => {
    const design = makeDesign({ joint: { type: "mitered_half_blind" } });
    const { layout } = fitted(design);
    const corner = build(design);
    const thickness = inches(0.75);
    const width = inches(6);
    expect(wedges(corner.tailBoard)).toHaveLength(layout.tails.length);
    expect(wedges(corner.pinBoard)).toHaveLength(layout.pins.length);
    for (const wedge of [...wedges(corner.tailBoard), ...wedges(corner.pinBoard)]) {
      expect(wedge.ridge.every(([x, y]) => x === 0 && y === 0)).toBe(true);
      expect(wedge.base.every(([, y]) => y === thickness)).toBe(true);
      expect(wedge.base.map(([x]) => x)).toEqual([0, thickness, thickness, 0]);
    }
    const miters = corner.pinBoard.solids.filter((solid) => solid.kind === "prism").slice(1);
    expect(miters).toEqual([
      {
        kind: "prism",
        outline: [
          [0, 0, 0],
          [thickness, 0, 0],
          [thickness, thickness, 0],
        ],
        extrusion: [0, 0, width],
      },
    ]);
    expect(corner.tailBoard.solids.filter((solid) => solid.kind === "prism")).toHaveLength(1);
    expect(lowest(corner.pinBoard, 0)).toBe(0);
    expect(lowest(corner.tailBoard, 1)).toBe(0);
  });

  it("brings a mitered half-blind joint's narrow pins to a point at the outer corner", () => {
    const design = makeDesign({
      joint: { type: "mitered_half_blind" },
      layout: { type: "even", pinWidth: inches(3 / 16) },
    });
    const pins = wedges(build({ ...design, slope: 8 }).pinBoard);
    expect(pins.length).toBeGreaterThan(0);
    for (const { ridge } of pins) {
      expect(ridge[0][2]).toBeCloseTo(ridge[1][2], 9);
    }
  });

  it.each([
    ["the suggested", undefined],
    ["a 3⁄4″", inches(0.75)],
  ] as const)(
    "hides a secret mitered joint's dovetails between the laps, with %s edge to first pin",
    (_, miter) => {
      const joint: Joint = { type: "secret_mitered", lap: inches(0.1875), edge: miter };
      const design = makeDesign({ joint, layout: { type: "even" } });
      const { layout } = fitted(design);
      const corner = build(design);
      const lap = inches(0.1875);
      const thickness = inches(0.75);
      const [tailBody, tailLap, ...tailJoint] = corner.tailBoard.solids;
      const [pinBody, pinLap, ...pinJoint] = corner.pinBoard.solids;
      expect(tailBody?.kind).toBe("prism");
      expect(pinBody?.kind).toBe("prism");
      expect(tailLap).toEqual({
        kind: "prism",
        outline: [
          [0, 0, 0],
          [0, thickness, 0],
          [lap, thickness, 0],
          [lap, lap, 0],
        ],
        extrusion: [0, 0, inches(6)],
      });
      expect(pinLap).toEqual({
        kind: "prism",
        outline: [
          [0, 0, 0],
          [thickness, 0, 0],
          [thickness, lap, 0],
          [lap, lap, 0],
        ],
        extrusion: [0, 0, inches(6)],
      });
      expect(tailJoint).toHaveLength(layout.tails.length + 2);
      expect(pinJoint).toHaveLength(layout.pins.length + 2);
      for (const solid of [...tailJoint, ...pinJoint]) {
        for (const [x, y] of points(solid)) {
          expect(x).toBeGreaterThanOrEqual(lap - 1e-9);
          expect(y).toBeGreaterThanOrEqual(lap - 1e-9);
        }
      }
      for (const wedge of wedges(corner.tailBoard)) {
        expect(points(wedge).every(([x, y]) => x <= y + 1e-9)).toBe(true);
      }
      for (const wedge of wedges(corner.pinBoard)) {
        expect(points(wedge).every(([x, y]) => x >= y - 1e-9)).toBe(true);
      }
      expect(lowest(corner.tailBoard, 1)).toBe(0);
      expect(lowest(corner.pinBoard, 0)).toBe(0);
    },
  );

  it("colors the boards by species", () => {
    const corner = build(makeDesign());
    expect(corner.tailBoard.color).toBe(SPECIES["maple"]?.color);
    expect(corner.pinBoard.color).toBe(SPECIES["walnut"]?.color);
    expect(build(makeDesign({ species: "cherry" })).tailBoard.color).toBe(SPECIES["cherry"]?.color);
  });

  it("takes the tail board apart by a quarter of the width", () => {
    expect(build(makeDesign()).explode).toEqual([-inches(1.5), 0, 0]);
  });
});
