import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { CornerBoard } from "../../../src/core/geometry/corner";
import type { Design } from "../../../src/core/design/design";
import type { Point3 } from "../../../src/core/geometry/point";
import type { BoardBuffers } from "../../../src/ui/view3d/boardBuffers";
import { boardBuffers } from "../../../src/ui/view3d/boardBuffers";
import type { DesignOptions } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

function cube(x: number): {
  kind: "prism";
  outline: ReadonlyArray<Point3>;
  extrusion: Point3;
} {
  return {
    kind: "prism",
    outline: [
      [x, 0, 0],
      [x + 1, 0, 0],
      [x + 1, 1, 0],
      [x, 1, 0],
    ],
    extrusion: [0, 0, 1],
  };
}

function edgeCount(buffers: { edges: Float32Array }): number {
  return buffers.edges.length / 6;
}

const NEAR = 1e-3;

function vertex(values: Float32Array, at: number): Point3 {
  return [values[at] ?? 0, values[at + 1] ?? 0, values[at + 2] ?? 0];
}

function minus(a: Point3, b: Point3): Point3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Point3, b: Point3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function onTriangle(point: Point3, a: Point3, b: Point3, c: Point3, normal: Point3): boolean {
  if (Math.abs(dot(minus(point, a), normal)) > NEAR) {
    return false;
  }
  const v0 = minus(b, a);
  const v1 = minus(c, a);
  const v2 = minus(point, a);
  const d00 = dot(v0, v0);
  const d01 = dot(v0, v1);
  const d11 = dot(v1, v1);
  const d20 = dot(v2, v0);
  const d21 = dot(v2, v1);
  const denominator = d00 * d11 - d01 * d01;
  const v = (d11 * d20 - d01 * d21) / denominator;
  const w = (d00 * d21 - d01 * d20) / denominator;
  const slack = NEAR / Math.sqrt(Math.max(d00, d11));
  return v >= -slack && w >= -slack && v + w <= 1 + slack;
}

function cross(a: Point3, b: Point3): Point3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function scaled(point: Point3, factor: number): Point3 {
  return [point[0] * factor, point[1] * factor, point[2] * factor];
}

function plus(a: Point3, b: Point3): Point3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function direction(point: Point3): string {
  return point.map((value) => Math.round(value * 100) + 0).join(",");
}

interface Triangle {
  readonly corners: readonly [Point3, Point3, Point3];
  readonly normal: Point3;
}

function triangles(buffers: BoardBuffers): ReadonlyArray<Triangle> {
  const all: Array<Triangle> = [];
  for (let at = 0; at < buffers.positions.length; at += 9) {
    all.push({
      corners: [
        vertex(buffers.positions, at),
        vertex(buffers.positions, at + 3),
        vertex(buffers.positions, at + 6),
      ],
      normal: vertex(buffers.normals, at),
    });
  }
  return all;
}

function covered(point: Point3, normal: Point3, all: ReadonlyArray<Triangle>): boolean {
  const key = direction(normal);
  return all.some(
    (triangle) =>
      direction(triangle.normal) === key && onTriangle(point, ...triangle.corners, triangle.normal),
  );
}

function strayEdges(buffers: BoardBuffers): ReadonlyArray<Point3> {
  const all = triangles(buffers);
  const stray: Array<Point3> = [];
  for (let at = 0; at < buffers.edges.length; at += 6) {
    const from = vertex(buffers.edges, at);
    const to = vertex(buffers.edges, at + 3);
    const middle = scaled(plus(from, to), 0.5);
    const along = minus(to, from);
    const unit = scaled(along, 1 / Math.hypot(...along));
    const normals = new Map(
      all
        .filter(({ corners, normal }) => onTriangle(middle, ...corners, normal))
        .map(({ normal }) => [direction(normal), normal] as const),
    );
    const sheets = new Map<string, { readonly normal: Point3; readonly side: Point3 }>();
    for (const normal of normals.values()) {
      const across = cross(normal, unit);
      const side = scaled(across, 1 / Math.hypot(...across));
      for (const sign of [1, -1]) {
        const toward = scaled(side, sign);
        if (covered(plus(middle, scaled(toward, 10 * NEAR)), normal, all)) {
          sheets.set(`${direction(normal)}|${direction(toward)}`, { normal, side: toward });
        }
      }
    }
    const shown = [...sheets.values()].filter(
      ({ normal, side }) => !sheets.has(`${direction(scaled(normal, -1))}|${direction(side)}`),
    );
    const flat =
      shown.length === 0 ||
      (shown.length === 2 &&
        shown.every(({ normal }) => direction(normal) === direction(shown[0]?.normal ?? normal)));
    if (flat) {
      stray.push(middle);
    }
  }
  return stray;
}

function tJunctions(buffers: BoardBuffers): ReadonlyArray<Point3> {
  const all = triangles(buffers);
  const corners = [
    ...new Map(
      all.flatMap((triangle) =>
        triangle.corners.map((point) => [direction(scaled(point, 10)), point] as const),
      ),
    ).values(),
  ];
  const found: Array<Point3> = [];
  for (const {
    corners: [a, b, c],
  } of all) {
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const along = minus(to, from);
      const squared = dot(along, along);
      for (const point of corners) {
        const offset = minus(point, from);
        const at = dot(offset, along) / squared;
        if (at * Math.sqrt(squared) < NEAR || (1 - at) * Math.sqrt(squared) < NEAR) {
          continue;
        }
        const off = minus(offset, scaled(along, at));
        if (Math.hypot(...off) < NEAR) {
          found.push(point);
        }
      }
    }
  }
  return found;
}

function backToBack(buffers: BoardBuffers): ReadonlyArray<Point3> {
  const all = triangles(buffers);
  return all
    .map(({ corners: [a, b, c], normal }) => ({
      middle: scaled(plus(plus(a, b), c), 1 / 3),
      normal,
    }))
    .filter(({ middle, normal }) => covered(middle, scaled(normal, -1), all))
    .map(({ middle }) => middle);
}

function proudBoards(options: DesignOptions): ReadonlyArray<CornerBoard> {
  const { corner } = fittedOf(makeDesign({ proud: 1 / 16, ...options }));
  return [corner.tailBoard, corner.pinBoard];
}

describe("boardBuffers", () => {
  it("makes a cube of twelve triangles facing out, and its twelve edges", () => {
    const buffers = boardBuffers({ solids: [cube(0)], color: "#ffffff" });
    expect(buffers.positions.length).toBe(12 * 9);
    expect(buffers.normals.length).toBe(12 * 9);
    expect(edgeCount(buffers)).toBe(12);
    for (let at = 0; at < buffers.positions.length; at += 9) {
      const p = Array.from(buffers.positions.slice(at, at + 9));
      const n = Array.from(buffers.normals.slice(at, at + 3));
      const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] = p;
      const ux = bx - ax;
      const uy = by - ay;
      const uz = bz - az;
      const vx = cx - ax;
      const vy = cy - ay;
      const vz = cz - az;
      const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const facing = normal.reduce((sum, value, index) => sum + value * (n[index] ?? 0), 0);
      expect(facing).toBeGreaterThan(0);
      const center = [(ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3];
      const out = center.reduce((sum, value, index) => sum + (value - 0.5) * (n[index] ?? 0), 0);
      expect(out).toBeGreaterThan(0);
    }
  });

  it("hides the seam between two pieces that make one flat face", () => {
    const buffers = boardBuffers({ solids: [cube(0), cube(1)], color: "#ffffff" });
    expect(edgeCount(buffers)).toBe(16);
    const seam = [];
    for (let at = 0; at < buffers.edges.length; at += 6) {
      if (buffers.edges[at] === 1 && buffers.edges[at + 3] === 1) {
        seam.push(at);
      }
    }
    expect(seam).toEqual([]);
  });

  it("skips flat faces and joins bevels to their base", () => {
    const flat = boardBuffers({
      solids: [{ kind: "prism", outline: cube(0).outline, extrusion: [0, 0, 0] }],
      color: "#ffffff",
    });
    expect(flat.positions.length).toBe(4 * 9);
    const bevel = boardBuffers({
      solids: [
        {
          kind: "bevel",
          end: [
            [0.1, 0.1, 0],
            [0.9, 0.1, 0],
            [0.9, 0.9, 0],
            [0.1, 0.9, 0],
          ],
          base: [
            [0, 0, 0.1],
            [1, 0, 0.1],
            [1, 1, 0.1],
            [0, 1, 0.1],
          ],
        },
      ],
      color: "#ffffff",
    });
    expect(bevel.positions.length).toBe(12 * 9);
    expect(edgeCount(bevel)).toBe(12);
  });

  it("closes a wedge with five faces, or four sides about a pyramid's point", () => {
    const base: readonly [Point3, Point3, Point3, Point3] = [
      [0, 1, 0],
      [1, 1, 0],
      [1, 1, 1],
      [0, 1, 1],
    ];
    const wedge = boardBuffers({
      solids: [
        {
          kind: "wedge",
          base,
          ridge: [
            [0, 0, 0.25],
            [0, 0, 0.75],
          ],
        },
      ],
      color: "#ffffff",
    });
    expect(wedge.positions.length).toBe((2 + 1 + 2 + 1 + 2) * 9);
    expect(edgeCount(wedge)).toBe(9);
    const pyramid = boardBuffers({
      solids: [
        {
          kind: "wedge",
          base,
          ridge: [
            [0, 0, 0.5],
            [0, 0, 0.5],
          ],
        },
      ],
      color: "#ffffff",
    });
    expect(pyramid.positions.length).toBe((2 + 4) * 9);
    expect(edgeCount(pyramid)).toBe(8);
  });

  it("draws a fitted corner's boards", () => {
    const { corner } = fittedOf(
      makeDesign({ proud: 1 / 16, joint: { type: "half_blind", lap: 4 } }),
    );
    for (const board of [corner.tailBoard, corner.pinBoard]) {
      const buffers = boardBuffers(board);
      expect(buffers.positions.length % 9).toBe(0);
      expect(buffers.edges.length).toBeGreaterThan(0);
      expect(buffers.positions.every(Number.isFinite)).toBe(true);
    }
  });

  describe.each<[string, DesignOptions]>([
    ["through", { chamfer: 0 }],
    ["through, chamfered", { chamfer: 1 / 32 }],
    ["half-blind", { joint: { type: "half_blind", lap: inches(1 / 4) }, chamfer: 0 }],
    [
      "half-blind, chamfered",
      { joint: { type: "half_blind", lap: inches(1 / 4) }, chamfer: 1 / 32 },
    ],
    [
      "mitered",
      { joint: { type: "mitered", top: inches(1 / 4), bottom: inches(1 / 4) }, chamfer: 0 },
    ],
    [
      "mitered, chamfered",
      { joint: { type: "mitered", top: inches(1 / 4), bottom: inches(1 / 4) }, chamfer: 1 / 32 },
    ],
    ["mitered with half tails", { joint: halfTailJoint(), chamfer: 0 }],
    ["mitered with half tails, chamfered", { joint: halfTailJoint(), chamfer: 1 / 32 }],
    [
      "mitered with a half tail at the top, chamfered",
      { joint: halfTailJoint(true, false), chamfer: 1 / 32 },
    ],
    ["mitered with a half tail at the bottom", { joint: halfTailJoint(false, true), chamfer: 0 }],
    [
      "mitered with half tails, graduated",
      { joint: halfTailJoint(), layout: { type: "graduated", tails: 3 }, chamfer: 1 / 32 },
    ],
  ])("a proud %s corner", (_, options) => {
    const boards = proudBoards(options).map(boardBuffers);

    it("draws no edge across a flat face", () => {
      for (const buffers of boards) {
        expect(strayEdges(buffers)).toEqual([]);
      }
    });

    it("leaves out the faces pressed together inside a board", () => {
      for (const buffers of boards) {
        expect(backToBack(buffers)).toEqual([]);
      }
    });

    it("meets every triangle corner to corner, with no corner on another triangle's side", () => {
      for (const buffers of boards) {
        expect(tJunctions(buffers)).toEqual([]);
      }
    });
  });

  describe.each<[string, Design]>([
    ["default", makeDesign({ joint: { type: "mitered_half_blind" } })],
    [
      "top half-pin miter, bottom butt",
      makeDesign({ joint: { type: "mitered_half_blind", top: inches(0.75) } }),
    ],
    [
      "half-tail miters at both ends",
      makeDesign({
        joint: {
          type: "mitered_half_blind",
          top: inches(0.75),
          bottom: inches(0.5),
          topStyle: "half_tail",
          bottomStyle: "half_tail",
        },
      }),
    ],
    [
      "graduated",
      makeDesign({
        joint: { type: "mitered_half_blind" },
        layout: { type: "graduated", tails: 3 },
      }),
    ],
  ])("a %s mitered half-blind corner", (_, design) => {
    const { corner } = fittedOf(design);
    const boards = [corner.tailBoard, corner.pinBoard].map(boardBuffers);

    it("draws no edge across a flat face", () => {
      for (const buffers of boards) {
        expect(strayEdges(buffers)).toEqual([]);
      }
    });

    it("leaves out the faces pressed together inside a board", () => {
      for (const buffers of boards) {
        expect(backToBack(buffers)).toEqual([]);
      }
    });

    it("meets every triangle corner to corner, with no corner on another triangle's side", () => {
      for (const buffers of boards) {
        expect(tJunctions(buffers)).toEqual([]);
      }
    });
  });

  describe.each<[string, Design]>([
    ["default", makeDesign({ joint: secretJoint(), layout: { type: "even" } })],
    [
      "3⁄4″ edge to first pin",
      makeDesign({
        joint: { type: "secret_mitered", lap: inches(0.1875), edge: inches(0.75) },
        layout: { type: "even" },
      }),
    ],
    [
      "thick lap, narrow edge",
      makeDesign({
        joint: { type: "secret_mitered", lap: inches(0.375), edge: inches(0.0625) },
        layout: { type: "even", tails: 3 },
      }),
    ],
    [
      "wide-pinned",
      makeDesign({ joint: secretJoint(), layout: { type: "even", tails: 2, pinWidth: inches(1) } }),
    ],
  ])("a %s secret mitered corner", (_, design) => {
    const { corner } = fittedOf(design);
    const boards = [corner.tailBoard, corner.pinBoard].map(boardBuffers);

    it("draws no edge across a flat face", () => {
      for (const buffers of boards) {
        expect(strayEdges(buffers)).toEqual([]);
      }
    });

    it("leaves out the faces pressed together inside a board", () => {
      for (const buffers of boards) {
        expect(backToBack(buffers)).toEqual([]);
      }
    });

    it("meets every triangle corner to corner, with no corner on another triangle's side", () => {
      for (const buffers of boards) {
        expect(tJunctions(buffers)).toEqual([]);
      }
    });
  });
});
