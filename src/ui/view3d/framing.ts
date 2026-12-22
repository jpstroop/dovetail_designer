import { Box3 } from "three";
import { Sphere } from "three";
import { Vector3 } from "three";
import type { Point3 } from "../../core/geometry/point";
import { UI } from "../uiConfig";

const VIEW = UI.view3d;
const HALF_VIEW = (VIEW.fieldOfView * Math.PI) / 360;
const PER_HEIGHT = VIEW.edgeRoom / Math.tan(HALF_VIEW);

/** The direction the camera starts from, one unit long. */
export const EYE: Readonly<Vector3> = new Vector3(...VIEW.eye).normalize();

const RIGHT: Readonly<Vector3> = new Vector3(0, 0, 1).cross(EYE).normalize();
const UP: Readonly<Vector3> = new Vector3().crossVectors(EYE, RIGHT);

/** What the camera frames: the boards together and taken apart at once. */
export interface Framing {
  /**
   * What the camera looks at and turns around: straight below or above the middle of the boards,
   * so that they start with as much room over them as under them.
   */
  readonly target: Readonly<Vector3>;
  /** The radius of the sphere around the box that holds the boards both ways. */
  readonly radius: number;
  /** Every corner of the boards both ways from the target, three numbers each. */
  readonly points: Float32Array;
}

function bothWays(pin: Float32Array, tail: Float32Array, explode: Point3): Float32Array {
  const points = new Float32Array(pin.length + 2 * tail.length);
  points.set(pin);
  points.set(tail, pin.length);
  const apart = pin.length + tail.length;
  const shift = new Vector3(...explode);
  const point = new Vector3();
  for (let at = 0; at < tail.length; at += 3) {
    point
      .fromArray(tail, at)
      .add(shift)
      .toArray(points, apart + at);
  }
  return points;
}

/**
 * Frames two boards, given as their corners when together, three numbers each, and how far the
 * tail board moves to take them apart.
 */
export function framing(pin: Float32Array, tail: Float32Array, explode: Point3): Framing {
  const points = bothWays(pin, tail, explode);
  const { center, radius } = new Box3().setFromArray(points).getBoundingSphere(new Sphere());
  const point = new Vector3();
  let above = -Infinity;
  let below = -Infinity;
  for (let at = 0; at < points.length; at += 3) {
    point.fromArray(points, at).sub(center);
    const nearer = point.dot(EYE);
    const height = point.dot(UP) * PER_HEIGHT;
    above = Math.max(above, nearer + height);
    below = Math.max(below, nearer - height);
  }
  const target = center.clone();
  target.z -= (below - above) / (2 * UP.z * PER_HEIGHT);
  for (let at = 0; at < points.length; at += 3) {
    point.fromArray(points, at).sub(target).toArray(points, at);
  }
  return { target, radius, points };
}

/**
 * How far from its target the camera starts, in a canvas of the given width over height:
 * `UI.view3d.margin` sets it, which keeps the boards within the view's height, unless the view is
 * so narrow that it would cut off their sides, and the camera starts as near as shows them whole.
 */
export function homeDistance({ radius, points }: Framing, aspect: number): number {
  const perWidth = PER_HEIGHT / aspect;
  const point = new Vector3();
  let distance = (radius * VIEW.margin) / Math.sin(HALF_VIEW);
  for (let at = 0; at < points.length; at += 3) {
    point.fromArray(points, at);
    distance = Math.max(distance, point.dot(EYE) + Math.abs(point.dot(RIGHT)) * perWidth);
  }
  return distance;
}
