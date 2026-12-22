import { DirectionalLight } from "three";
import { Vector3 } from "three";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { CameraRig } from "../../../src/ui/view3d/cameraRig";
import { cameraRig } from "../../../src/ui/view3d/cameraRig";
import type { Framing } from "../../../src/ui/view3d/framing";
import { EYE } from "../../../src/ui/view3d/framing";
import { homeDistance } from "../../../src/ui/view3d/framing";
import { UI } from "../../../src/ui/uiConfig";
import { mediaQuery } from "../../support/mediaQuery";

const VIEW = UI.view3d;
const NARROW = 0.5;
const CANVAS_HEIGHT = 400;
const FRAME_MS = 16;

let rigs: Array<CameraRig> = [];

afterEach(() => {
  for (const rig of rigs) {
    rig.dispose();
  }
  rigs = [];
  document.body.replaceChildren();
  vi.useRealTimers();
});

interface Rigged {
  readonly rig: CameraRig;
  readonly render: () => void;
  readonly canvas: HTMLCanvasElement;
}

function rigged(): Rigged {
  const render = vi.fn();
  const canvas = document.createElement("canvas");
  document.body.append(canvas);
  const rig = cameraRig(canvas, render);
  rigs.push(rig);
  return { rig, render, canvas };
}

function expectNear(actual: Vector3, expected: Vector3): void {
  expect(actual.distanceTo(expected)).toBeLessThan(1e-6);
}

function cube(target: Vector3, half: number): Framing {
  const ends = [-half, half];
  const points = ends.flatMap((x) => ends.flatMap((y) => ends.flatMap((z) => [x, y, z])));
  return { target, radius: half * Math.sqrt(3), points: Float32Array.from(points) };
}

function homeOf(around: Framing, aspect = 1): Vector3 {
  return EYE.clone().multiplyScalar(homeDistance(around, aspect)).add(around.target);
}

function lookedAt(rig: CameraRig): Vector3 {
  const light = new DirectionalLight();
  rig.aim(light);
  return light.target.position;
}

function rightDrag(canvas: HTMLCanvasElement, clientX: number, clientY: number): void {
  Object.defineProperty(canvas, "clientHeight", { value: CANVAS_HEIGHT, configurable: true });
  const mouse = { bubbles: true, pointerId: 1, pointerType: "mouse", button: 2 };
  canvas.dispatchEvent(new PointerEvent("pointerdown", mouse));
  canvas.dispatchEvent(new PointerEvent("pointermove", { ...mouse, clientX, clientY }));
  canvas.dispatchEvent(new PointerEvent("pointerup", mouse));
}

describe("cameraRig", () => {
  it("frames boards from the starting direction, then keeps the turn and zoom as they change", () => {
    const { rig } = rigged();
    const first = cube(new Vector3(1, 2, 3), 10);
    const distance = homeDistance(first, 1);
    rig.frame(first);
    expectNear(rig.camera.position, homeOf(first));
    expect(rig.camera.near).toBeCloseTo(distance / VIEW.clipRatio, 6);
    expect(rig.camera.far).toBeCloseTo(distance * VIEW.clipRatio, 6);
    rig.camera.position.set(1 + distance / 2, 2, 3);
    rig.frame(cube(new Vector3(4, 5, 6), 20));
    expectNear(rig.camera.position, new Vector3(4 + distance, 5, 6));
  });

  it("starts where the boards fit once the canvas has its size", () => {
    const { rig } = rigged();
    const around = cube(new Vector3(1, 2, 3), 10);
    rig.frame(around);
    rig.resize(NARROW);
    expect(rig.camera.aspect).toBe(NARROW);
    expect(homeDistance(around, NARROW)).toBeGreaterThan(homeDistance(around, 1) * 1.1);
    expectNear(rig.camera.position, homeOf(around, NARROW));
  });

  it("frames for the canvas's size when that comes first", () => {
    const { rig } = rigged();
    rig.resize(NARROW);
    expect(rig.camera.aspect).toBe(NARROW);
    const around = cube(new Vector3(1, 2, 3), 10);
    rig.frame(around);
    expectNear(rig.camera.position, homeOf(around, NARROW));
  });

  it("keeps the turn and zoom when the canvas changes size with room to spare", () => {
    const { rig } = rigged();
    rig.resize(2);
    rig.frame(cube(new Vector3(), 10));
    rig.camera.position.set(0, 25, 0);
    rig.resize(3);
    expectNear(rig.camera.position, new Vector3(0, 25, 0));
  });

  it("keeps a moved view where it was moved to when the canvas changes size", () => {
    const { rig, canvas } = rigged();
    const around = cube(new Vector3(1, 2, 3), 10);
    rig.resize(2);
    rig.frame(around);
    rightDrag(canvas, 60, 40);
    const target = lookedAt(rig);
    const position = rig.camera.position.clone();
    expect(target.distanceTo(around.target)).toBeGreaterThan(1);
    rig.resize(3);
    expectNear(lookedAt(rig), target);
    expectNear(rig.camera.position, position);
    rig.resize(NARROW);
    const by = homeDistance(around, NARROW) / homeDistance(around, 3);
    expect(by).toBeGreaterThan(1.1);
    expectNear(lookedAt(rig), target);
    expectNear(rig.camera.position, position.sub(target).multiplyScalar(by).add(target));
  });

  it("puts the light above the camera by the boards' reach, aimed where it looks", () => {
    const { rig } = rigged();
    const around = cube(new Vector3(5, 0, 0), 4);
    const light = new DirectionalLight();
    rig.aim(light);
    expectNear(light.position, rig.camera.position);
    rig.frame(around);
    rig.aim(light);
    expectNear(light.position, homeOf(around).add(new Vector3(0, 0, around.radius)));
    expectNear(light.target.position, around.target);
  });

  it("resets the view at once when reduced motion is asked for", () => {
    mediaQuery(UI.reducedMotion, true);
    const { rig, render } = rigged();
    const around = cube(new Vector3(1, 1, 1), 5);
    rig.frame(around);
    rig.camera.position.set(0, 0, 50);
    rig.reset();
    expectNear(rig.camera.position, homeOf(around));
    expect(render).toHaveBeenCalled();
  });

  it("glides back to the start, or stops where it is when disposed", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { rig, render } = rigged();
    const around = cube(new Vector3(), 10);
    rig.frame(around);
    rig.camera.position.set(0, 0, 50);
    rig.reset();
    vi.advanceTimersByTime(VIEW.animationMs / 2);
    const between = rig.camera.position.clone();
    expect(between.distanceTo(homeOf(around))).toBeGreaterThan(1e-3);
    expect(between.distanceTo(new Vector3(0, 0, 50))).toBeGreaterThan(1e-3);
    vi.advanceTimersByTime(VIEW.animationMs);
    expectNear(rig.camera.position, homeOf(around));
    expect(render).toHaveBeenCalled();
    rig.camera.position.set(0, 0, 50);
    rig.reset();
    rig.dispose();
    vi.advanceTimersByTime(VIEW.animationMs * 2);
    expectNear(rig.camera.position, new Vector3(0, 0, 50));
  });

  it("stops a glide under way when the view is reset at once", () => {
    const motion = mediaQuery(UI.reducedMotion, false);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { rig } = rigged();
    const around = cube(new Vector3(), 10);
    rig.frame(around);
    rig.camera.position.set(0, 0, 50);
    rig.reset();
    vi.advanceTimersByTime(VIEW.animationMs / 2);
    expect(rig.camera.position.distanceTo(homeOf(around))).toBeGreaterThan(1e-3);
    motion.change(true);
    rig.reset();
    expectNear(rig.camera.position, homeOf(around));
    vi.advanceTimersByTime(VIEW.animationMs / 4);
    expectNear(rig.camera.position, homeOf(around));
    vi.advanceTimersByTime(VIEW.animationMs);
    expectNear(rig.camera.position, homeOf(around));
  });

  it("glides to where the boards fit when they or the canvas change on the way", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { rig } = rigged();
    rig.frame(cube(new Vector3(), 10));
    rig.camera.position.set(0, 0, 50);
    rig.reset();
    vi.advanceTimersByTime(VIEW.animationMs / 2);
    const wider = cube(new Vector3(1, 2, 3), 20);
    rig.frame(wider);
    rig.resize(NARROW);
    vi.advanceTimersByTime(VIEW.animationMs / 2 - FRAME_MS);
    const almost = rig.camera.position.distanceTo(homeOf(wider, NARROW));
    expect(almost).toBeGreaterThan(1e-6);
    expect(almost).toBeLessThan(homeDistance(wider, NARROW) / 100);
    vi.advanceTimersByTime(VIEW.animationMs);
    expectNear(rig.camera.position, homeOf(wider, NARROW));
  });

  it("stops gliding when the view is turned", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { rig, canvas } = rigged();
    const around = cube(new Vector3(), 10);
    rig.frame(around);
    rig.camera.position.set(50, 0, 0);
    rig.reset();
    vi.advanceTimersByTime(VIEW.animationMs / 2);
    canvas.dispatchEvent(
      new PointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse", button: 0 }),
    );
    const turned = rig.camera.position.clone();
    vi.advanceTimersByTime(VIEW.animationMs * 2);
    expectNear(rig.camera.position, turned);
    expect(turned.distanceTo(homeOf(around))).toBeGreaterThan(1e-3);
  });
});
