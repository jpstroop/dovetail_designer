import { AmbientLight } from "three";
import { Box3 } from "three";
import { BufferAttribute } from "three";
import { BufferGeometry } from "three";
import { DirectionalLight } from "three";
import { Group } from "three";
import { LineBasicMaterial } from "three";
import { LineSegments } from "three";
import { Mesh } from "three";
import { MeshStandardMaterial } from "three";
import { PerspectiveCamera } from "three";
import { Quaternion } from "three";
import { Scene } from "three";
import { Sphere } from "three";
import { Vector3 } from "three";
import { WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Corner } from "../../core/geometry/corner";
import type { CornerBoard } from "../../core/geometry/corner";
import type { BoardRole } from "../../core/design/design";
import { UI } from "../uiConfig";
import { boardBuffers } from "./boardBuffers";

/** A live 3D view of a corner, drawn into a canvas. */
export interface CornerScene {
  /** Shows a corner, replacing the one shown before. */
  readonly show: (corner: Corner) => void;
  /** Moves the tail board out by the corner's exploded offset, or back, animated. */
  readonly setApart: (apart: boolean) => void;
  /** Hides a board, or shows it again; a hidden board stays hidden when a new corner is shown. */
  readonly setHidden: (board: BoardRole, hidden: boolean) => void;
  /** Turns, moves and zooms the camera back to where it starts for the corner shown. */
  readonly resetView: () => void;
  /** Frees the renderer and everything it drew. */
  readonly dispose: () => void;
}

/** Makes a corner's 3D view in a canvas, or gives undefined when the browser has no WebGL. */
export type SceneFactory = (canvas: HTMLCanvasElement) => CornerScene | undefined;

const VIEW = UI.view3d;
const EYE = new Vector3(...VIEW.eye).normalize();

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

interface Animation {
  readonly run: (apply: (t: number) => void) => void;
  readonly cancel: () => void;
}

function animation(render: () => void): Animation {
  let frame = 0;
  const cancel = (): void => {
    cancelAnimationFrame(frame);
  };
  return {
    run: (apply): void => {
      cancel();
      const start = performance.now();
      const step = (now: number): void => {
        const t = Math.min((now - start) / VIEW.animationMs, 1);
        apply(t);
        render();
        if (t < 1) {
          frame = requestAnimationFrame(step);
        }
      };
      frame = requestAnimationFrame(step);
    },
    cancel,
  };
}

interface Disposable {
  readonly dispose: () => void;
}

interface Board {
  readonly group: Group;
  readonly owned: Array<Disposable>;
}

function clear({ group, owned }: Board): void {
  for (const item of owned.splice(0)) {
    item.dispose();
  }
  group.clear();
}

function fill(target: Board, board: CornerBoard): void {
  clear(target);
  const { group, owned } = target;
  const buffers = boardBuffers(board);
  const surface = new BufferGeometry();
  surface.setAttribute("position", new BufferAttribute(buffers.positions, 3));
  surface.setAttribute("normal", new BufferAttribute(buffers.normals, 3));
  const wood = new MeshStandardMaterial({
    color: board.color,
    roughness: VIEW.roughness,
    metalness: VIEW.metalness,
    polygonOffset: true,
    polygonOffsetFactor: VIEW.edgeOffset,
    polygonOffsetUnits: VIEW.edgeOffset,
    dithering: true,
  });
  const lines = new BufferGeometry();
  lines.setAttribute("position", new BufferAttribute(buffers.edges, 3));
  const ink = new LineBasicMaterial({ color: VIEW.edgeColor });
  owned.push(surface, wood, lines, ink);
  group.add(new Mesh(surface, wood), new LineSegments(lines, ink));
}

/** The real corner scene: three.js with orbit controls. */
export const createCornerScene: SceneFactory = (canvas) => {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (context === null) {
    return undefined;
  }
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setClearColor(VIEW.clearColor, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(VIEW.fieldOfView, 1, VIEW.clipping.near, VIEW.clipping.far);
  camera.up.set(0, 0, 1);
  const light = new DirectionalLight(VIEW.lightColor, VIEW.keyLight);
  scene.add(new AmbientLight(VIEW.lightColor, VIEW.fillLight), light, light.target);
  const tailBoard: Board = { group: new Group(), owned: [] };
  const pinBoard: Board = { group: new Group(), owned: [] };
  const tail = tailBoard.group;
  const pin = pinBoard.group;
  scene.add(tail, pin);
  const controls = new OrbitControls(camera, canvas);
  const explode = new Vector3();
  const shift = new Vector3();
  const framed = new Vector3();
  const center = new Vector3();
  const toward = new Vector3();
  const homeTarget = new Vector3();
  const homePosition = new Vector3();
  const fromTarget = new Vector3();
  const fromDirection = new Vector3();
  const spin = new Quaternion();
  const turn = new Quaternion();
  const reach = new Box3();
  const tailReach = new Box3();
  const sphere = new Sphere();
  let progress = 0;
  let radius = 0;

  const render = (): void => {
    light.position.copy(camera.position);
    light.position.z += radius;
    light.target.position.copy(controls.target);
    renderer.render(scene, camera);
  };
  controls.addEventListener("change", render);
  const apartMotion = animation(render);
  const cameraMotion = animation(render);
  const stopCamera = (): void => {
    cameraMotion.cancel();
  };
  controls.addEventListener("start", stopCamera);

  const resize = (): void => {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const look = (target: Vector3, position: Vector3): void => {
    const distance = position.distanceTo(target);
    controls.target.copy(target);
    camera.position.copy(position);
    camera.near = distance / VIEW.clipRatio;
    camera.far = distance * VIEW.clipRatio;
    camera.updateProjectionMatrix();
    controls.update();
  };

  const bounds = (): Sphere => {
    tailReach.setFromObject(tail);
    reach.setFromObject(pin).union(tailReach);
    shift.copy(explode).multiplyScalar(1 - 2 * ease(progress));
    return reach.union(tailReach.translate(shift)).getBoundingSphere(sphere);
  };

  const home = (around: Sphere, into: Vector3): Vector3 =>
    into
      .copy(EYE)
      .multiplyScalar((around.radius * VIEW.margin) / Math.sin((VIEW.fieldOfView * Math.PI) / 360))
      .add(around.center);

  const frameCorner = (): void => {
    const around = bounds();
    const position =
      radius === 0
        ? home(around, framed)
        : framed
            .copy(camera.position)
            .sub(controls.target)
            .multiplyScalar(around.radius / radius)
            .add(around.center);
    radius = around.radius;
    look(around.center, position);
  };

  const place = (): void => {
    tail.position.copy(explode).multiplyScalar(ease(progress));
  };

  return {
    show: (corner): void => {
      fill(tailBoard, corner.tailBoard);
      fill(pinBoard, corner.pinBoard);
      explode.set(...corner.explode);
      place();
      frameCorner();
      render();
    },
    setApart: (apart): void => {
      const target = apart ? 1 : 0;
      const from = progress;
      apartMotion.run((t) => {
        progress = from + (target - from) * t;
        place();
      });
    },
    setHidden: (board, hidden): void => {
      (board === "pin" ? pin : tail).visible = !hidden;
      render();
    },
    resetView: (): void => {
      stopCamera();
      const around = bounds();
      const target = homeTarget.copy(around.center);
      const position = home(around, homePosition);
      radius = around.radius;
      if (window.matchMedia(UI.reducedMotion).matches) {
        look(target, position);
        render();
        return;
      }
      fromTarget.copy(controls.target);
      fromDirection.copy(camera.position).sub(fromTarget);
      const fromDistance = fromDirection.length();
      const toDistance = position.distanceTo(target);
      fromDirection.normalize();
      turn.setFromUnitVectors(fromDirection, EYE);
      cameraMotion.run((t) => {
        if (t === 1) {
          look(target, position);
          return;
        }
        const k = ease(t);
        center.copy(fromTarget).lerp(target, k);
        toward
          .copy(fromDirection)
          .applyQuaternion(spin.identity().slerp(turn, k))
          .multiplyScalar(fromDistance + (toDistance - fromDistance) * k);
        look(center, toward.add(center));
      });
    },
    dispose: (): void => {
      apartMotion.cancel();
      stopCamera();
      observer.disconnect();
      controls.removeEventListener("change", render);
      controls.removeEventListener("start", stopCamera);
      controls.dispose();
      clear(tailBoard);
      clear(pinBoard);
      renderer.dispose();
    },
  };
};
