import { PerspectiveCamera } from "three";
import { Vector3 } from "three";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { jointOfType } from "../../../src/core/design/designOfType";
import { withJoint } from "../../../src/core/design/withJoint";
import { JOINT_TYPES } from "../../../src/core/joint/joint";
import { UI } from "../../../src/ui/uiConfig";
import { boardBuffers } from "../../../src/ui/view3d/boardBuffers";
import type { Framing } from "../../../src/ui/view3d/framing";
import { EYE } from "../../../src/ui/view3d/framing";
import { framing } from "../../../src/ui/view3d/framing";
import { homeDistance } from "../../../src/ui/view3d/framing";
import { cornerOf } from "../../support/corners";
import { inches } from "../../support/makeDesign";

const VIEW = UI.view3d;
const DEFAULT = newDesign(CONFIG.startWidth, "in");
const PHONE = 0.85;
const LAPTOP = 1.9;
const WIDE = 5;

interface Framed {
  readonly around: Framing;
  readonly together: Float32Array;
}

function framed(design: Design): Framed {
  const corner = cornerOf(design);
  const pin = boardBuffers(corner.pinBoard).positions;
  const tail = boardBuffers(corner.tailBoard).positions;
  const around = framing(pin, tail, corner.explode);
  return { around, together: around.points.subarray(0, pin.length + tail.length) };
}

interface Extent {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/** Where points around the target land in the view as it starts, from -1 to 1 each way. */
function extent(around: Framing, points: Float32Array, aspect: number): Extent {
  const distance = homeDistance(around, aspect);
  const camera = new PerspectiveCamera(VIEW.fieldOfView, aspect, distance / 100, distance * 100);
  camera.up.set(0, 0, 1);
  camera.position.copy(EYE).multiplyScalar(distance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const seen = Array.from({ length: points.length / 3 }, (_, at) =>
    new Vector3().fromArray(points, at * 3).project(camera),
  );
  const across = seen.map(({ x }) => x);
  const upright = seen.map(({ y }) => y);
  return {
    left: Math.min(...across),
    right: Math.max(...across),
    bottom: Math.min(...upright),
    top: Math.max(...upright),
  };
}

function farthest({ left, right, bottom, top }: Extent): number {
  return Math.max(-left, right, -bottom, top);
}

describe("framing", () => {
  it("holds the boards together and apart, measured from the target", () => {
    const pin = Float32Array.of(0, 0, 0, 4, 2, 2);
    const tail = Float32Array.of(0, 0, 0, 2, 4, 2);
    const { target, radius, points } = framing(pin, tail, [-2, 0, 0]);
    expect([target.x, target.y]).toEqual([1, 2]);
    expect(radius).toBeCloseTo(Math.hypot(6, 4, 2) / 2, 6);
    const placed = Array.from({ length: points.length / 3 }, (_, at) =>
      new Vector3()
        .fromArray(points, at * 3)
        .add(target)
        .toArray()
        .map((value) => Math.round(value * 1e4) / 1e4 + 0),
    );
    expect(placed).toEqual([
      [0, 0, 0],
      [4, 2, 2],
      [0, 0, 0],
      [2, 4, 2],
      [-2, 0, 0],
      [0, 4, 2],
    ]);
  });
});

describe("homeDistance", () => {
  it("starts the default joint filling over three quarters of the view's height", () => {
    const { around, together } = framed(DEFAULT);
    const { bottom, top } = extent(around, together, LAPTOP);
    expect((top - bottom) / 2).toBeGreaterThan(0.75);
    expect((top - bottom) / 2).toBeLessThan(0.8);
  });

  it("leaves about as much room over the boards as under them", () => {
    const { around } = framed(DEFAULT);
    const { bottom, top } = extent(around, around.points, LAPTOP);
    expect(Math.abs(top + bottom)).toBeLessThan(0.05);
  });

  it.each(JOINT_TYPES)("keeps all of a %s joint in view, together and apart", (type) => {
    for (const width of [1, 2, 6, 36]) {
      for (const thickness of width === 36 ? [0.25, 2] : [0.25, width / 4]) {
        const board = { thickness: inches(thickness) };
        const design: Design = {
          ...newDesign(inches(width), "in"),
          tailBoard: board,
          pinBoard: board,
          layout: { type: "even", tails: 2, pinWidth: inches(thickness / 2) },
        };
        const { around } = framed(withJoint(design, jointOfType(design, type)));
        for (const aspect of [0.6, PHONE, 1, LAPTOP, WIDE]) {
          expect(farthest(extent(around, around.points, aspect))).toBeLessThanOrEqual(
            1 / VIEW.edgeRoom + 1e-6,
          );
        }
      }
    }
  });

  it("starts as near as fits when the view is too narrow for more", () => {
    const { around } = framed(DEFAULT);
    expect(homeDistance(around, PHONE)).toBeGreaterThan(homeDistance(around, LAPTOP));
    expect(farthest(extent(around, around.points, PHONE))).toBeCloseTo(1 / VIEW.edgeRoom, 5);
  });
});
