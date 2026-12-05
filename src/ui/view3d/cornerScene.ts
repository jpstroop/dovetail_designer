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
import { Scene } from "three";
import { Sphere } from "three";
import { Vector3 } from "three";
import { WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Corner } from "../../core/geometry/corner";
import type { CornerBoard } from "../../core/geometry/corner";
import { boardBuffers } from "./boardBuffers";

/** One of the corner's two boards. */
export type BoardName = "pin" | "tail";

/** A live 3D view of a corner, drawn into a canvas. */
export interface CornerScene {
  /** Shows a corner, replacing the one shown before. */
  readonly show: (corner: Corner) => void;
  /** Moves the tail board out by the corner's exploded offset, or back, animated. */
  readonly setApart: (apart: boolean) => void;
  /** Hides a board, or shows it again; a hidden board stays hidden when a new corner is shown. */
  readonly setHidden: (board: BoardName, hidden: boolean) => void;
  /** Frees the renderer and everything it drew. */
  readonly dispose: () => void;
}

/** Makes a corner's 3D view in a canvas, or gives undefined when the browser has no WebGL. */
export type SceneFactory = (canvas: HTMLCanvasElement) => CornerScene | undefined;

const EDGE_COLOR = 0x1f1a16;
const FIELD_OF_VIEW = 35;
const ANIMATION_MS = 450;
const EYE = new Vector3(-1, -1, 0.9).normalize();
const MARGIN = 1.15;

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

interface Disposable {
  readonly dispose: () => void;
}

interface Board {
  readonly group: Group;
  readonly owned: Array<Disposable>;
}

function clear({ group, owned }: Board): void {
  for (const item of owned.splice(0)) item.dispose();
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
    roughness: 0.85,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    dithering: true,
  });
  const lines = new BufferGeometry();
  lines.setAttribute("position", new BufferAttribute(buffers.edges, 3));
  const ink = new LineBasicMaterial({ color: EDGE_COLOR });
  owned.push(surface, wood, lines, ink);
  group.add(new Mesh(surface, wood), new LineSegments(lines, ink));
}

/** The real corner scene: three.js with orbit controls. */
export const createCornerScene: SceneFactory = (canvas) => {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (context === null) return undefined;
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 100000);
  camera.up.set(0, 0, 1);
  const light = new DirectionalLight(0xffffff, 2.4);
  scene.add(new AmbientLight(0xffffff, 1.1), light, light.target);
  const tailBoard: Board = { group: new Group(), owned: [] };
  const pinBoard: Board = { group: new Group(), owned: [] };
  const tail = tailBoard.group;
  const pin = pinBoard.group;
  scene.add(tail, pin);
  const controls = new OrbitControls(camera, canvas);
  const explode = new Vector3();
  let progress = 0;
  let frame = 0;
  let radius = 0;

  const render = (): void => {
    light.position.copy(camera.position).add(new Vector3(0, 0, radius));
    light.target.position.copy(controls.target);
    renderer.render(scene, camera);
  };
  controls.addEventListener("change", render);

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

  const frameCorner = (): void => {
    const box = new Box3().setFromObject(pin).union(new Box3().setFromObject(tail));
    const other = explode.clone().multiplyScalar(1 - 2 * ease(progress));
    const moved = new Box3().setFromObject(tail).translate(other);
    const sphere = box.union(moved).getBoundingSphere(new Sphere());
    const direction =
      radius === 0 ? EYE.clone() : camera.position.clone().sub(controls.target).normalize();
    const distance =
      radius === 0
        ? (sphere.radius * MARGIN) / Math.sin((FIELD_OF_VIEW * Math.PI) / 360)
        : (camera.position.distanceTo(controls.target) * sphere.radius) / radius;
    radius = sphere.radius;
    controls.target.copy(sphere.center);
    camera.position.copy(sphere.center).add(direction.multiplyScalar(distance));
    camera.near = distance / 100;
    camera.far = distance * 100;
    camera.updateProjectionMatrix();
    controls.update();
  };

  const place = (): void => {
    tail.position.copy(explode).multiplyScalar(ease(progress));
  };

  return {
    show: (corner) => {
      fill(tailBoard, corner.tailBoard);
      fill(pinBoard, corner.pinBoard);
      explode.set(...corner.explode);
      place();
      frameCorner();
      render();
    },
    setApart: (apart) => {
      cancelAnimationFrame(frame);
      const target = apart ? 1 : 0;
      const from = progress;
      const start = performance.now();
      const step = (now: number): void => {
        const t = Math.min((now - start) / ANIMATION_MS, 1);
        progress = from + (target - from) * t;
        place();
        render();
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
    setHidden: (board, hidden) => {
      (board === "pin" ? pin : tail).visible = !hidden;
      render();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.removeEventListener("change", render);
      controls.dispose();
      clear(tailBoard);
      clear(pinBoard);
      renderer.dispose();
    },
  };
};
