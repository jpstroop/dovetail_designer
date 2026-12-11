import type { DirectionalLight } from "three";
import { PerspectiveCamera } from "three";
import { Quaternion } from "three";
import type { Sphere } from "three";
import { Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { UI } from "../uiConfig";
import { ease } from "./motion";
import type { Motion } from "./motion";
import { motion } from "./motion";

/** The 3D view's camera, turned, moved and zoomed by the pointer around what it frames. */
export interface CameraRig {
  readonly camera: PerspectiveCamera;
  /** Fits the camera to a canvas of the given width over height. */
  readonly resize: (aspect: number) => void;
  /**
   * Frames the bounds: from the starting direction the first time, and after that from where the
   * camera is, moved in or out as the bounds grow or shrink.
   */
  readonly frame: (around: Sphere) => void;
  /**
   * Turns, moves and zooms the camera back to frame the bounds from the starting direction,
   * animated unless reduced motion is asked for; turning the view stops the animation.
   */
  readonly reset: (around: Sphere) => void;
  /** Puts a light above the camera, as far as the bounds framed reach, aimed where it looks. */
  readonly aim: (light: DirectionalLight) => void;
  /** Stops the camera's motion and frees the pointer controls. */
  readonly dispose: () => void;
}

const VIEW = UI.view3d;
const EYE = new Vector3(...VIEW.eye).normalize();

function look(
  camera: PerspectiveCamera,
  controls: OrbitControls,
  target: Vector3,
  position: Vector3,
): void {
  const distance = position.distanceTo(target);
  controls.target.copy(target);
  camera.position.copy(position);
  camera.near = distance / VIEW.clipRatio;
  camera.far = distance * VIEW.clipRatio;
  camera.updateProjectionMatrix();
  controls.update();
}

function home(around: Sphere, into: Vector3): Vector3 {
  return into
    .copy(EYE)
    .multiplyScalar((around.radius * VIEW.margin) / Math.sin((VIEW.fieldOfView * Math.PI) / 360))
    .add(around.center);
}

function glider(
  camera: PerspectiveCamera,
  controls: OrbitControls,
  cameraMotion: Motion,
): (target: Vector3, position: Vector3) => void {
  const center = new Vector3();
  const toward = new Vector3();
  const fromTarget = new Vector3();
  const fromDirection = new Vector3();
  const spin = new Quaternion();
  const turn = new Quaternion();
  return (target, position) => {
    fromTarget.copy(controls.target);
    fromDirection.copy(camera.position).sub(fromTarget);
    const fromDistance = fromDirection.length();
    const toDistance = position.distanceTo(target);
    fromDirection.normalize();
    turn.setFromUnitVectors(fromDirection, EYE);
    cameraMotion.run((t) => {
      if (t === 1) {
        look(camera, controls, target, position);
        return;
      }
      const k = ease(t);
      center.copy(fromTarget).lerp(target, k);
      toward
        .copy(fromDirection)
        .applyQuaternion(spin.identity().slerp(turn, k))
        .multiplyScalar(fromDistance + (toDistance - fromDistance) * k);
      look(camera, controls, center, toward.add(center));
    });
  };
}

/** A camera for a canvas, with orbit controls, which calls `render` whenever it moves. */
export function cameraRig(canvas: HTMLCanvasElement, render: () => void): CameraRig {
  const camera = new PerspectiveCamera(VIEW.fieldOfView, 1, VIEW.clipping.near, VIEW.clipping.far);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  const cameraMotion = motion(render);
  const stop = (): void => {
    cameraMotion.cancel();
  };
  controls.addEventListener("change", render);
  controls.addEventListener("start", stop);
  const framed = new Vector3();
  const homeTarget = new Vector3();
  const homePosition = new Vector3();
  const glide = glider(camera, controls, cameraMotion);
  let radius = 0;

  return {
    camera,
    resize: (aspect): void => {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
    frame: (around): void => {
      const position =
        radius === 0
          ? home(around, framed)
          : framed
              .copy(camera.position)
              .sub(controls.target)
              .multiplyScalar(around.radius / radius)
              .add(around.center);
      radius = around.radius;
      look(camera, controls, around.center, position);
    },
    reset: (around): void => {
      stop();
      const target = homeTarget.copy(around.center);
      const position = home(around, homePosition);
      radius = around.radius;
      if (window.matchMedia(UI.reducedMotion).matches) {
        look(camera, controls, target, position);
        render();
        return;
      }
      glide(target, position);
    },
    aim: (light): void => {
      light.position.copy(camera.position);
      light.position.z += radius;
      light.target.position.copy(controls.target);
    },
    dispose: (): void => {
      stop();
      controls.removeEventListener("change", render);
      controls.removeEventListener("start", stop);
      controls.dispose();
    },
  };
}
