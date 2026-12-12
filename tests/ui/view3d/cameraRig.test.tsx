import { DirectionalLight } from "three";
import { Sphere } from "three";
import { Vector3 } from "three";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { CameraRig } from "../../../src/ui/view3d/cameraRig";
import { cameraRig } from "../../../src/ui/view3d/cameraRig";
import { UI } from "../../../src/ui/uiConfig";

const VIEW = UI.view3d;
const EYE = new Vector3(...VIEW.eye).normalize();
const DISTANCE = VIEW.margin / Math.sin((VIEW.fieldOfView * Math.PI) / 360);

let rigs: Array<CameraRig> = [];

afterEach(() => {
  for (const rig of rigs) {
    rig.dispose();
  }
  rigs = [];
  document.body.replaceChildren();
  vi.useRealTimers();
});

function reducedMotion(reduced: boolean): void {
  Object.defineProperty(window, "matchMedia", {
    value: (query: string) => ({ matches: reduced && query === UI.reducedMotion }),
    configurable: true,
  });
}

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

function homeOf(around: Sphere): Vector3 {
  return EYE.clone()
    .multiplyScalar(around.radius * DISTANCE)
    .add(around.center);
}

describe("cameraRig", () => {
  it("frames bounds from the starting direction, then keeps the turn as they change", () => {
    const { rig } = rigged();
    const first = new Sphere(new Vector3(1, 2, 3), 10);
    rig.frame(first);
    expectNear(rig.camera.position, homeOf(first));
    expect(rig.camera.near).toBeCloseTo((10 * DISTANCE) / VIEW.clipRatio, 6);
    expect(rig.camera.far).toBeCloseTo(10 * DISTANCE * VIEW.clipRatio, 6);
    rig.camera.position.set(1 + 10 * DISTANCE, 2, 3);
    rig.frame(new Sphere(new Vector3(1, 2, 3), 20));
    expectNear(rig.camera.position, new Vector3(1 + 20 * DISTANCE, 2, 3));
  });

  it("fits the camera to the canvas", () => {
    const { rig } = rigged();
    rig.resize(2);
    expect(rig.camera.aspect).toBe(2);
  });

  it("puts the light above the camera by the bounds' reach, aimed where it looks", () => {
    const { rig } = rigged();
    const around = new Sphere(new Vector3(5, 0, 0), 4);
    rig.frame(around);
    const light = new DirectionalLight();
    rig.aim(light);
    expectNear(light.position, homeOf(around).add(new Vector3(0, 0, 4)));
    expectNear(light.target.position, around.center);
  });

  it("resets the view at once when reduced motion is asked for", () => {
    reducedMotion(true);
    const { rig, render } = rigged();
    rig.frame(new Sphere(new Vector3(), 10));
    rig.camera.position.set(0, 0, 50);
    const around = new Sphere(new Vector3(1, 1, 1), 5);
    rig.reset(around);
    expectNear(rig.camera.position, homeOf(around));
    expect(render).toHaveBeenCalled();
  });

  it("glides back to the start, or stops where it is when disposed", () => {
    reducedMotion(false);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { rig, render } = rigged();
    const around = new Sphere(new Vector3(), 10);
    rig.frame(around);
    rig.camera.position.set(0, 0, 50);
    rig.reset(around);
    vi.advanceTimersByTime(VIEW.animationMs / 2);
    const between = rig.camera.position.clone();
    expect(between.distanceTo(homeOf(around))).toBeGreaterThan(1e-3);
    expect(between.distanceTo(new Vector3(0, 0, 50))).toBeGreaterThan(1e-3);
    vi.advanceTimersByTime(VIEW.animationMs);
    expectNear(rig.camera.position, homeOf(around));
    expect(render).toHaveBeenCalled();
    rig.camera.position.set(0, 0, 50);
    rig.reset(around);
    rig.dispose();
    vi.advanceTimersByTime(VIEW.animationMs * 2);
    expectNear(rig.camera.position, new Vector3(0, 0, 50));
  });

  it("stops a glide under way when the view is reset at once", () => {
    reducedMotion(false);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { rig } = rigged();
    const around = new Sphere(new Vector3(), 10);
    rig.frame(around);
    rig.camera.position.set(0, 0, 50);
    rig.reset(around);
    vi.advanceTimersByTime(VIEW.animationMs / 2);
    expect(rig.camera.position.distanceTo(homeOf(around))).toBeGreaterThan(1e-3);
    reducedMotion(true);
    rig.reset(around);
    expectNear(rig.camera.position, homeOf(around));
    vi.advanceTimersByTime(VIEW.animationMs / 4);
    expectNear(rig.camera.position, homeOf(around));
    vi.advanceTimersByTime(VIEW.animationMs);
    expectNear(rig.camera.position, homeOf(around));
  });

  it("stops gliding when the view is turned", () => {
    reducedMotion(false);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { rig, canvas } = rigged();
    const around = new Sphere(new Vector3(), 10);
    rig.frame(around);
    rig.camera.position.set(50, 0, 0);
    rig.reset(around);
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
