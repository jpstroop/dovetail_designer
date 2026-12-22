import type { DirectionalLight } from "three";
import { PerspectiveCamera } from "three";
import { Quaternion } from "three";
import { Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { UI } from "../uiConfig";
import type { Framing } from "./framing";
import { EYE } from "./framing";
import { homeDistance } from "./framing";
import { ease } from "./motion";
import type { Motion } from "./motion";
import { motion } from "./motion";

/** The 3D view's camera, turned, moved and zoomed by the pointer around what it frames. */
export interface CameraRig {
  readonly camera: PerspectiveCamera;
  /**
   * Fits the camera to a canvas of the given width over height, moving it in or out as what it
   * frames has room to start larger or smaller there.
   */
  readonly resize: (aspect: number) => void;
  /**
   * Frames the boards: from the starting direction the first time, and after that from where the
   * camera is, moved in or out as they grow or shrink.
   */
  readonly frame: (around: Framing) => void;
  /**
   * Turns, moves and zooms the camera back to frame the boards from the starting direction,
   * animated unless reduced motion is asked for; turning the view stops the animation.
   */
  readonly reset: () => void;
  /** Puts a light above the camera, as far as the boards framed reach, aimed where it looks. */
  readonly aim: (light: DirectionalLight) => void;
  /** Stops the camera's motion and frees the pointer controls. */
  readonly dispose: () => void;
}

const VIEW = UI.view3d;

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
    fromDirection.normalize();
    turn.setFromUnitVectors(fromDirection, EYE);
    cameraMotion.run((t) => {
      if (t === 1) {
        look(camera, controls, target, position);
        return;
      }
      const k = ease(t);
      const toDistance = position.distanceTo(target);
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
  const position = new Vector3();
  const homeTarget = new Vector3();
  const homePosition = new Vector3();
  const glide = glider(camera, controls, cameraMotion);
  let framed: Framing | undefined;
  let distance = 0;

  const settle = (around: Framing): number => {
    const before = distance;
    distance = homeDistance(around, camera.aspect);
    homeTarget.copy(around.target);
    homePosition.copy(EYE).multiplyScalar(distance).add(homeTarget);
    return distance / before;
  };
  const rescale = (target: Vector3, by: number): void => {
    position.copy(camera.position).sub(controls.target).multiplyScalar(by).add(target);
    look(camera, controls, target, position);
  };

  return {
    camera,
    resize: (aspect): void => {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      if (framed !== undefined) {
        rescale(controls.target, settle(framed));
      }
    },
    frame: (around): void => {
      const by = settle(around);
      if (framed === undefined) {
        look(camera, controls, homeTarget, homePosition);
      } else {
        rescale(homeTarget, by);
      }
      framed = around;
    },
    reset: (): void => {
      stop();
      if (window.matchMedia(UI.reducedMotion).matches) {
        look(camera, controls, homeTarget, homePosition);
        render();
        return;
      }
      glide(homeTarget, homePosition);
    },
    aim: (light): void => {
      light.position.copy(camera.position);
      light.position.z += framed?.radius ?? 0;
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
