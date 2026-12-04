import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Point3 } from "../../../src/core/geometry/point";
import { boardBuffers } from "../../../src/ui/view3d/boardBuffers";
import { makeDesign } from "../../makeDesign";
import { fittedOf } from "../fitted";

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
      const cross = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const dot = cross.reduce((sum, value, index) => sum + value * (n[index] ?? 0), 0);
      expect(dot).toBeGreaterThan(0);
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
      if (buffers.edges[at] === 1 && buffers.edges[at + 3] === 1) seam.push(at);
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
});
