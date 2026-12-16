import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { CornerBoard } from "../../../src/core/geometry/corner";
import type { Design } from "../../../src/core/design/design";
import { alongZ } from "../../../src/core/geometry/lift";
import type { Point3 } from "../../../src/core/geometry/point";
import { rectangle } from "../../../src/core/geometry/point";
import type { Prism } from "../../../src/core/geometry/solid";
import { prism } from "../../../src/core/geometry/solid";
import { centroid } from "../../../src/core/geometry/vector";
import { cross } from "../../../src/core/geometry/vector";
import { dot } from "../../../src/core/geometry/vector";
import { minus } from "../../../src/core/geometry/vector";
import { boardBuffers } from "../../../src/ui/view3d/boardBuffers";
import type { DesignOptions } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";
import { backToBack } from "../../support/meshChecks";
import { strayEdges } from "../../support/meshChecks";
import { tJunctions } from "../../support/meshChecks";

function cube(x: number): Prism {
  return prism(
    rectangle([x, x + 1], [0, 1]).map((corner) => alongZ(corner, 0)),
    [0, 0, 1],
  );
}

function edgeCount(buffers: { edges: Float32Array }): number {
  return buffers.edges.length / 6;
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
    const point = (values: Float32Array, at: number): Point3 => [
      values[at] ?? 0,
      values[at + 1] ?? 0,
      values[at + 2] ?? 0,
    ];
    for (let at = 0; at < buffers.positions.length; at += 9) {
      const a = point(buffers.positions, at);
      const b = point(buffers.positions, at + 3);
      const c = point(buffers.positions, at + 6);
      const n = point(buffers.normals, at);
      expect(dot(cross(minus(b, a), minus(c, a)), n)).toBeGreaterThan(0);
      expect(dot(minus(centroid([a, b, c]), [0.5, 0.5, 0.5]), n)).toBeGreaterThan(0);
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
      solids: [prism(cube(0).outline, [0, 0, 0])],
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
    const { corner } = fittedOf(makeDesign({ joint: { type: "half_blind", lap: 4 } }));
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
    ["half-blind", makeDesign({ joint: { type: "half_blind", lap: inches(1 / 4) } })],
    [
      "half-blind, graduated",
      makeDesign({
        joint: { type: "half_blind", lap: inches(1 / 8) },
        layout: { type: "graduated", tails: 3 },
      }),
    ],
    ["butt mitered half-blind", makeDesign({ joint: { type: "mitered_half_blind" } })],
    [
      "mitered half-blind, top half-pin miter, bottom butt",
      makeDesign({ joint: { type: "mitered_half_blind", top: inches(0.75) } }),
    ],
    [
      "mitered half-blind, half-tail miters at both ends",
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
      "mitered half-blind, graduated",
      makeDesign({
        joint: { type: "mitered_half_blind" },
        layout: { type: "graduated", tails: 3 },
      }),
    ],
  ])("a flush %s corner", (_, design) => {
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
