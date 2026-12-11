import type { KeyboardEvent } from "react";
import type { MouseEvent } from "react";
import type { PointerEvent } from "react";
import { useEffect } from "react";
import { useReducer } from "react";
import { useState } from "react";
import { UI } from "../uiConfig";
import type { Fraction } from "./zoom";
import type { Zoom } from "./zoom";
import type { ZoomStep } from "./zoom";
import { FIT } from "./zoom";
import { isFit } from "./zoom";
import { viewFraction } from "./zoom";
import { wheelFactor } from "./zoom";
import { zoomed } from "./zoom";

/** The zoom of a drawing and the handlers that change it, for its `<svg>`. */
export interface ZoomGestures {
  readonly zoom: Zoom;
  /** Whether the drawing is being dragged to pan it. */
  readonly dragging: boolean;
  /** Steps the zoom in or out, or back to fit. */
  readonly step: (step: ZoomStep) => void;
  /** Takes the `<svg>`, to zoom it with Ctrl-scroll or a pinch. */
  readonly attach: (svg: SVGSVGElement | null) => void;
  /** The `<svg>`'s handlers for the keys, double-clicks and drags that zoom and pan it. */
  readonly handlers: ZoomHandlers;
}

/** The handlers of the keys, double-clicks and drags that zoom and pan a drawing. */
export interface ZoomHandlers {
  readonly onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => void;
  readonly onDoubleClick: (event: MouseEvent<SVGSVGElement>) => void;
  readonly onPointerDown: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerMove: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerUp: () => void;
  readonly onPointerCancel: () => void;
}

interface ScreenPoint {
  readonly clientX: number;
  readonly clientY: number;
}

const ZOOM_KEYS: Readonly<Record<string, "in" | "out">> = { "+": "in", "=": "in", "-": "out" };

/**
 * The zoom of a drawing of the given `aspect` (width over height): in and out with the + and −
 * keys, a double-click, a pinch or Ctrl-scroll toward the pointer, and panned by dragging when
 * zoomed in.
 */
export function useZoomGestures(aspect: number): ZoomGestures {
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const [zoom, dispatch] = useReducer(zoomed, FIT);
  const [grab, setGrab] = useState<ScreenPoint | undefined>(undefined);

  useEffect(() => {
    if (svg === null) {
      return;
    }
    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }
      event.preventDefault();
      dispatch({
        type: "zoom",
        factor: wheelFactor(event.deltaY, event.deltaMode === WheelEvent.DOM_DELTA_LINE),
        at: viewFraction(event.clientX, event.clientY, svg.getBoundingClientRect(), aspect),
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return (): void => {
      svg.removeEventListener("wheel", onWheel);
    };
  }, [svg, aspect]);

  const end = (): void => {
    setGrab(undefined);
  };

  const fractionOf = (point: ScreenPoint, element: Element): Fraction =>
    viewFraction(point.clientX, point.clientY, element.getBoundingClientRect(), aspect);

  return {
    zoom,
    dragging: grab !== undefined,
    step: (type): void => {
      dispatch({ type });
    },
    attach: setSvg,
    handlers: {
      onKeyDown: (event): void => {
        const type = ZOOM_KEYS[event.key];
        if (type === undefined) {
          return;
        }
        event.preventDefault();
        dispatch({ type });
      },
      onDoubleClick: (event): void => {
        dispatch({
          type: "zoom",
          factor: UI.zoom.step,
          at: fractionOf(event, event.currentTarget),
        });
      },
      onPointerDown: (event): void => {
        if (isFit(zoom) || event.button !== 0) {
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setGrab({ clientX: event.clientX, clientY: event.clientY });
      },
      onPointerMove: (event): void => {
        if (grab === undefined) {
          return;
        }
        const from = fractionOf(grab, event.currentTarget);
        const to = fractionOf(event, event.currentTarget);
        dispatch({ type: "pan", by: [to[0] - from[0], to[1] - from[1]] });
        setGrab({ clientX: event.clientX, clientY: event.clientY });
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}
