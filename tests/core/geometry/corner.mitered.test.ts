import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { CornerBoard } from "../../../src/core/geometry/corner";
import type { Prism } from "../../../src/core/geometry/solid";
import type { Joint } from "../../../src/core/joint/joint";
import { endOf } from "../../../src/core/joint/joint";
import { cornerOf } from "../../support/corners";
import { MITERED_HALF_BLIND } from "../../support/corners";
import { lowest } from "../../support/solids";
import { wedges } from "../../support/solids";
import { fittedOf } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { solidPoints } from "../../support/solids";

describe("buildCorner for mitered half-blind and secret mitered joints", () => {
  it("runs a mitered half-blind joint's pins through and splits each tail's place at the miter", () => {
    const design = makeDesign({ joint: { type: "mitered_half_blind" } });
    const { layout } = fittedOf(design);
    const corner = cornerOf(design);
    const thickness = inches(0.75);
    const tails = wedges(corner.tailBoard);
    const laps = wedges(corner.pinBoard);
    expect(tails).toHaveLength(layout.tails.length);
    expect(laps).toHaveLength(layout.tails.length);
    for (const wedge of tails) {
      expect(wedge.ridge.every(([x, y]) => x === 0 && y === 0)).toBe(true);
      expect(wedge.base.every(([, y]) => y === thickness)).toBe(true);
      expect(wedge.base.map(([x]) => x)).toEqual([0, thickness, thickness, 0]);
    }
    for (const wedge of laps) {
      expect(wedge.ridge.every(([x, y]) => x === thickness && y === thickness)).toBe(true);
      expect(wedge.base.every(([, y]) => y === 0)).toBe(true);
      expect(wedge.base.map(([x]) => x)).toEqual([0, thickness, thickness, 0]);
    }
    expect(corner.tailBoard.solids.filter((solid) => solid.kind === "prism")).toHaveLength(1);
    expect(lowest(corner.pinBoard, 0)).toBeCloseTo(0, 9);
    expect(lowest(corner.tailBoard, 1)).toBe(0);
  });

  it.each(MITERED_HALF_BLIND)(
    "builds a mitered half-blind joint with ends top $top $topStyle, bottom $bottom $bottomStyle",
    (joint) => {
      const design = makeDesign({ joint });
      const { frame, layout } = fittedOf(design);
      const corner = cornerOf(design);
      const thickness = inches(0.75);
      const width = inches(6);
      const triangles = (board: CornerBoard): ReadonlyArray<Prism> =>
        board.solids.flatMap((solid) =>
          solid.kind === "prism" && solid.outline.length === 3 ? [solid] : [],
        );
      const spans = (prisms: ReadonlyArray<Prism>): ReadonlyArray<ReadonlyArray<number>> =>
        prisms.map(({ outline, extrusion }) => {
          const from = outline[0]?.[2] ?? 0;
          return [from, from + extrusion[2]];
        });
      const miters = [
        ...(joint.bottom === undefined ? [] : [[0, joint.bottom]]),
        ...(joint.top === undefined ? [] : [[width - joint.top, width]]),
      ];
      expect(spans(triangles(corner.tailBoard))).toEqual(miters);
      expect(spans(triangles(corner.pinBoard))).toEqual(miters);
      for (const miter of triangles(corner.tailBoard)) {
        expect(miter.outline.map(([x, y]) => [x, y])).toEqual([
          [0, 0],
          [0, thickness],
          [thickness, thickness],
        ]);
      }
      expect(frame.spanStart).toBe(joint.bottom ?? 0);
      expect(frame.spanEnd).toBe(width - (joint.top ?? 0));
      const first = endOf(joint, "bottom") === "half_tail" ? layout.tails[0] : layout.pins[0];
      const last = endOf(joint, "top") === "half_tail" ? layout.tails.at(-1) : layout.pins.at(-1);
      expect(first?.low).toBeCloseTo(frame.spanStart, 9);
      expect(last?.high).toBeCloseTo(frame.spanEnd, 9);
      const tailWedges = wedges(corner.tailBoard);
      const pinWedges = wedges(corner.pinBoard);
      expect(tailWedges).toHaveLength(layout.tails.length);
      expect(pinWedges).toHaveLength(layout.tails.length);
      for (const wedge of tailWedges) {
        expect(solidPoints(wedge).every(([x, y]) => x <= y + 1e-9)).toBe(true);
      }
      for (const wedge of pinWedges) {
        expect(solidPoints(wedge).every(([x, y]) => x >= y - 1e-9)).toBe(true);
      }
      const pins = corner.pinBoard.solids.filter(
        (solid) => solid.kind === "prism" && solid.outline.length === 4,
      );
      expect(pins).toHaveLength(1 + layout.pins.length);
      for (const pin of pins.slice(1)) {
        expect(pin.kind === "prism" && pin.extrusion).toEqual([thickness, 0, 0]);
        expect(pin.kind === "prism" && pin.outline.every(([x]) => x === 0)).toBe(true);
      }
      expect(lowest(corner.pinBoard, 0)).toBeCloseTo(0, 9);
      expect(lowest(corner.tailBoard, 1)).toBe(0);
    },
  );

  it.each([
    ["the suggested", undefined],
    ["a 3⁄4″", inches(0.75)],
  ] as const)(
    "hides a secret mitered joint's dovetails between the laps, with %s edge to first pin",
    (_, miter) => {
      const joint: Joint = { type: "secret_mitered", lap: inches(0.1875), edge: miter };
      const design = makeDesign({ joint, layout: { type: "even" } });
      const { layout } = fittedOf(design);
      const corner = cornerOf(design);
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
        for (const [x, y] of solidPoints(solid)) {
          expect(x).toBeGreaterThanOrEqual(lap - 1e-9);
          expect(y).toBeGreaterThanOrEqual(lap - 1e-9);
        }
      }
      for (const wedge of wedges(corner.tailBoard)) {
        expect(solidPoints(wedge).every(([x, y]) => x <= y + 1e-9)).toBe(true);
      }
      for (const wedge of wedges(corner.pinBoard)) {
        expect(solidPoints(wedge).every(([x, y]) => x >= y - 1e-9)).toBe(true);
      }
      expect(lowest(corner.tailBoard, 1)).toBe(0);
      expect(lowest(corner.pinBoard, 0)).toBe(0);
    },
  );
});
