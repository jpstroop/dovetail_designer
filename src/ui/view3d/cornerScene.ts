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
import { Scene } from "three";
import { Sphere } from "three";
import { Vector3 } from "three";
import { WebGLRenderer } from "three";
import type { Corner } from "../../core/geometry/corner";
import type { CornerBoard } from "../../core/geometry/corner";
import type { BoardRole } from "../../core/design/design";
import { UI } from "../uiConfig";
import { boardBuffers } from "./boardBuffers";
import type { CameraRig } from "./cameraRig";
import { cameraRig } from "./cameraRig";
import { ease } from "./motion";
import { motion } from "./motion";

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

function fitCanvas(canvas: HTMLCanvasElement, renderer: WebGLRenderer, rig: CameraRig): boolean {
  const { clientWidth: width, clientHeight: height } = canvas;
  if (width === 0 || height === 0) {
    return false;
  }
  renderer.setSize(width, height, false);
  rig.resize(width / height);
  return true;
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
  const light = new DirectionalLight(VIEW.lightColor, VIEW.keyLight);
  scene.add(new AmbientLight(VIEW.lightColor, VIEW.fillLight), light, light.target);
  const tailBoard: Board = { group: new Group(), owned: [] };
  const pinBoard: Board = { group: new Group(), owned: [] };
  const { group: tail } = tailBoard;
  const { group: pin } = pinBoard;
  scene.add(tail, pin);
  const rig = cameraRig(canvas, render);
  const explode = new Vector3();
  const shift = new Vector3();
  const reach = new Box3();
  const tailReach = new Box3();
  const sphere = new Sphere();
  let progress = 0;

  function render(): void {
    rig.aim(light);
    renderer.render(scene, rig.camera);
  }
  const apartMotion = motion(render);

  const observer = new ResizeObserver(() => {
    if (fitCanvas(canvas, renderer, rig)) {
      render();
    }
  });
  observer.observe(canvas);

  const bounds = (): Sphere => {
    tailReach.setFromObject(tail);
    reach.setFromObject(pin).union(tailReach);
    shift.copy(explode).multiplyScalar(1 - 2 * ease(progress));
    return reach.union(tailReach.translate(shift)).getBoundingSphere(sphere);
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
      rig.frame(bounds());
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
      rig.reset(bounds());
    },
    dispose: (): void => {
      apartMotion.cancel();
      rig.dispose();
      observer.disconnect();
      clear(tailBoard);
      clear(pinBoard);
      renderer.dispose();
    },
  };
};
