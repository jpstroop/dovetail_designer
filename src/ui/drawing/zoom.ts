import { UI } from "../uiConfig";
import type { Box } from "../../core/drawing/figureBounds";

/**
 * How far the layout drawing is zoomed and where: `scale` times the fit, centered on the point at
 * fractions `u` across and `v` down the whole figure. Relative to the figure, so it carries over
 * when the figure changes.
 */
export interface Zoom {
  readonly scale: number;
  readonly u: number;
  readonly v: number;
}

/** A point as fractions across and down a view. */
export type Fraction = readonly [number, number];

/** A rectangle on screen, in pixels. */
export interface ScreenRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** A zoom that needs nothing more: a step in or out, or back to fit. */
export type ZoomStep = "in" | "out" | "fit";

/**
 * A change to the zoom: a step in or out, back to fit, zooming by a factor about a point, or
 * panning.
 */
export type ZoomAction =
  | { readonly type: ZoomStep }
  | { readonly type: "zoom"; readonly factor: number; readonly at: Fraction }
  | { readonly type: "pan"; readonly by: Fraction };

/** The whole figure in view. */
export const FIT: Zoom = { scale: 1, u: 0.5, v: 0.5 };

const CENTER: Fraction = [0.5, 0.5];

function clamp(value: number, low: number, high: number): number {
  return value < low ? low : value > high ? high : value;
}

function clamped(scale: number, u: number, v: number): Zoom {
  const s = clamp(scale, 1, UI.zoom.max);
  const half = 0.5 / s;
  return { scale: s, u: clamp(u, half, 1 - half), v: clamp(v, half, 1 - half) };
}

function zoomAbout(zoom: Zoom, factor: number, [x, y]: Fraction): Zoom {
  const scale = clamp(zoom.scale * factor, 1, UI.zoom.max);
  const shift = 1 / zoom.scale - 1 / scale;
  return clamped(scale, zoom.u + (x - 0.5) * shift, zoom.v + (y - 0.5) * shift);
}

/** The zoom after an action, kept within the fit and the closest zoom, and within the figure. */
export function zoomed(zoom: Zoom, action: ZoomAction): Zoom {
  switch (action.type) {
    case "in":
      return zoomAbout(zoom, UI.zoom.step, CENTER);
    case "out":
      return zoomAbout(zoom, 1 / UI.zoom.step, CENTER);
    case "fit":
      return FIT;
    case "zoom":
      return zoomAbout(zoom, action.factor, action.at);
    case "pan":
      return clamped(
        zoom.scale,
        zoom.u - action.by[0] / zoom.scale,
        zoom.v - action.by[1] / zoom.scale,
      );
  }
}

/** Whether the zoom is at its widest, at scale 1, showing the whole figure. */
export function isFit(zoom: Zoom): boolean {
  return zoom.scale === 1;
}

/** Whether the zoom is as close as it goes. */
export function isClosest(zoom: Zoom): boolean {
  return zoom.scale === UI.zoom.max;
}

/** The part of a figure's box a zoom shows. */
export function zoomBox(box: Box, zoom: Zoom): Box {
  const width = box.width / zoom.scale;
  const height = box.height / zoom.scale;
  return {
    x: box.x + zoom.u * box.width - width / 2,
    y: box.y + zoom.v * box.height - height / 2,
    width,
    height,
  };
}

/**
 * Where a point on screen falls in a view drawn to fit inside `rect` and centered there, keeping
 * its `aspect` (width over height), as fractions across and down the view.
 */
export function viewFraction(x: number, y: number, rect: ScreenRect, aspect: number): Fraction {
  const width = Math.min(rect.width, rect.height * aspect);
  const height = width / aspect;
  return [
    (x - rect.left - (rect.width - width) / 2) / width,
    (y - rect.top - (rect.height - height) / 2) / height,
  ];
}

/** The zoom factor for a wheel's vertical delta, in pixels or, for `lines`, in lines. */
export function wheelFactor(delta: number, lines: boolean): number {
  const pixels = lines ? delta * UI.zoom.wheelLine : delta;
  return Math.exp(-pixels * UI.zoom.wheelRate);
}
