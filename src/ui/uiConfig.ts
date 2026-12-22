import { PHONE_SCREEN } from "dtaw-common";

/**
 * Every setting the UI uses that isn't a slider's range or a drawing's size, in one place.
 */
export const UI = {
  /** The media query that asks for reduced motion. */
  reducedMotion: "(prefers-reduced-motion: reduce)",
  /** The media query for a phone's screen, the width below which the page stacks for one. */
  phone: PHONE_SCREEN,
  /**
   * The media query for the narrowest phones, where the toolbar gives the design's name a line of
   * its own and the layout's choices take less padding to stay on one row.
   */
  narrowPhone: "(max-width: 359px)",
  /** Zooming the layout drawing on screen. */
  zoom: {
    /** Each step of the zoom buttons and keys, and a double-click, zooms by this factor. */
    step: 1.5,
    /** The closest zoom, as a multiple of fitting the whole drawing. */
    max: 8,
    /** A pinch or Ctrl-scroll zooms by e to the power of this rate times its pixels. */
    wheelRate: 0.002,
    /** Pixels in a line, for a wheel that scrolls by lines. */
    wheelLine: 16,
  },
  /** The 3D view of the corner. */
  view3d: {
    /** The color of the boards' drawn edges. */
    edgeColor: 0x1f1a16,
    /** The color the canvas clears to, drawn fully transparent. */
    clearColor: 0x000000,
    /** The color of the lights. */
    lightColor: 0xffffff,
    /** The strength of the light that follows the camera. */
    keyLight: 2.4,
    /** The strength of the light that fills every side. */
    fillLight: 1.1,
    /** The wood's roughness, from 0 for a mirror to 1 for none. */
    roughness: 0.85,
    /** How metallic the wood looks: not at all. */
    metalness: 0,
    /** How far the boards' faces are pushed back in depth, so their edges draw over them. */
    edgeOffset: 1,
    /** The camera's vertical field of view, in degrees. */
    fieldOfView: 35,
    /** The camera's near and far planes before it first frames the corner. */
    clipping: { near: 1, far: 100000 },
    /** Once framed, the camera's near and far planes: its distance over and times this. */
    clipRatio: 100,
    /** The direction the camera looks from at the start, before it is normalized. */
    eye: [-1, -1, 0.9],
    /**
     * How far back the camera starts, as a multiple of the distance at which the corner's bounding
     * sphere just fills the view's height; farther where the view is too narrow for that. Below 1
     * the corner could be cut off at the top or bottom.
     */
    margin: 1,
    /** The least room a framed corner keeps at the sides: the view's width over what it fills. */
    edgeRoom: 1.02,
    /** How long taking the corner apart, putting it together or resetting the view takes. */
    animationMs: 450,
  },
  /** Building the 3D view's triangles and edges from the corner's solids, in millimeters. */
  mesh: {
    /** How close two points, or a point and a line, must be to count as touching. */
    tolerance: 1e-4,
    /** Below this length a vector counts as none, with no direction. */
    flat: 1e-12,
    /** Normals are compared rounded to this many parts of a unit. */
    normalSnap: 1e3,
    /** The size of the grid cells points are sorted into to find them quickly. */
    cell: 1,
    /** A shift of the rounding grid, so round numbers don't sit on its boundaries. */
    gridShift: 1 / Math.PI,
  },
} as const;
