import type { JSX } from "react";
import { useEffect } from "react";
import { useReducer } from "react";
import { useRef } from "react";
import { useState } from "react";
import type { Segment } from "../controls/Segmented";
import { CONFIG } from "../../core/config";
import { Segmented } from "../controls/Segmented";
import { FigureShapes } from "./FigureShapes";
import { figureLabel } from "./FigureShapes";
import { listed } from "./FigureShapes";
import { viewBoxOf } from "./FigureShapes";
import type { LayoutFigure } from "./layoutFigure";
import type { Marking } from "./layoutFigure";
import type { Fraction } from "./zoom";
import { FIT } from "./zoom";
import { isClosest } from "./zoom";
import { isFit } from "./zoom";
import { viewFraction } from "./zoom";
import { wheelFactor } from "./zoom";
import { zoomBox } from "./zoom";
import { zoomed } from "./zoom";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function captionOf(figure: LayoutFigure): string {
  const keys = listed(
    [
      "Dotted areas are the pin board",
      ...(figure.hatched.length > 0 ? ["hatched faces are mitered"] : []),
      ...(figure.hiddenLines === "" ? [] : ["dashed lines are hidden edges"]),
    ],
    true,
  );
  if (figure.hidden) {
    return (
      "The joint is hidden on both faces, so this is the tail board’s inside face, marked " +
      "after rebating both ends. Beside it are the top and bottom ends " +
      `of the corner and both boards’ rebated ends, drawn apart. ${keys}.`
    );
  }
  if (figure.views.length === 1) {
    return (
      "The tail board’s outside face. The tails are the wood that stays, and the dotted areas " +
      "are the pin board."
    );
  }
  const beside = figure.views.includes("pin_end")
    ? ", the pin board’s end to its right, and at the far right,"
    : ", and at the right,";
  return `The tail board’s outside face${beside} the top and bottom ends of the corner. ${keys}.`;
}

const MARKINGS: ReadonlyArray<Segment<Marking>> = [
  { value: "none", label: "None" },
  { value: "dimensions", label: "Dimensions" },
  { value: "distances", label: "Distances from the top edge" },
];

const ZOOM_KEYS: Readonly<Record<string, "in" | "out">> = { "+": "in", "=": "in", "-": "out" };

interface ScreenPoint {
  readonly clientX: number;
  readonly clientY: number;
}

/**
 * The layout of the tail board's outside face, or for a joint hidden on both faces, of the joint
 * inside the laps, as marked on the rebated ends, with a choice of marking it with nothing, its
 * dimensions or the running distances from the top edge. Its heading is a button that scrolls the
 * layout into view, smoothly unless reduced motion is asked for. It zooms with its buttons, the +
 * and − keys, a double-click, a pinch or Ctrl-scroll toward the pointer, and pans by dragging when
 * zoomed in. The zoom is relative to the figure, so it stays when the figure changes. Print prints
 * the layout at full size.
 */
export function LayoutDrawing({
  figure,
  printable,
  onMarking,
}: {
  readonly figure: LayoutFigure;
  /** Whether Print is offered: only while the design works, not while a stale layout shows. */
  readonly printable: boolean;
  readonly onMarking: (marking: Marking) => void;
}): JSX.Element {
  const section = useRef<HTMLElement>(null);
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const [zoom, dispatch] = useReducer(zoomed, FIT);
  const [grab, setGrab] = useState<ScreenPoint | undefined>(undefined);
  const { box } = figure;
  const aspect = box.width / box.height;
  const fit = isFit(zoom);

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

  const fractionOf = (point: ScreenPoint, element: Element): Fraction =>
    viewFraction(point.clientX, point.clientY, element.getBoundingClientRect(), aspect);

  return (
    <section ref={section} className="panel drawing" aria-label="Layout drawing">
      <div className="bar">
        <h2 className="heading">
          <button
            type="button"
            className="heading-button"
            title="Scroll to the layout"
            onClick={() => {
              const still = window.matchMedia(REDUCED_MOTION).matches;
              section.current?.scrollIntoView({
                behavior: still ? "auto" : "smooth",
                block: "start",
              });
            }}
          >
            Layout
          </button>
        </h2>
        <div className="actions">
          <Segmented label="Show" options={MARKINGS} value={figure.marking} onChange={onMarking} />
          <div className="actions" role="group" aria-label="Zoom">
            <button
              type="button"
              className="button zoom-button"
              aria-label="Zoom in"
              title="Zoom in"
              disabled={isClosest(zoom)}
              onClick={() => {
                dispatch({ type: "in" });
              }}
            >
              +
            </button>
            <button
              type="button"
              className="button zoom-button"
              aria-label="Zoom out"
              title="Zoom out"
              disabled={fit}
              onClick={() => {
                dispatch({ type: "out" });
              }}
            >
              −
            </button>
            <button
              type="button"
              className="button"
              title="Fit the whole layout"
              disabled={fit}
              onClick={() => {
                dispatch({ type: "fit" });
              }}
            >
              Fit
            </button>
          </div>
          <button
            type="button"
            className="button"
            title="Print the layout at full size"
            disabled={!printable}
            onClick={() => {
              window.print();
            }}
          >
            Print
          </button>
        </div>
      </div>
      <svg
        ref={setSvg}
        className={`layout-svg${fit ? "" : grab === undefined ? " zoomed" : " zoomed dragging"}`}
        viewBox={viewBoxOf(zoomBox(box, zoom))}
        tabIndex={0}
        onKeyDown={(event) => {
          const step = ZOOM_KEYS[event.key];
          if (step === undefined) {
            return;
          }
          event.preventDefault();
          dispatch({ type: step });
        }}
        onDoubleClick={(event) => {
          dispatch({
            type: "zoom",
            factor: CONFIG.layoutZoom.step,
            at: fractionOf(event, event.currentTarget),
          });
        }}
        onPointerDown={(event) => {
          if (fit || event.button !== 0) {
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          setGrab({ clientX: event.clientX, clientY: event.clientY });
        }}
        onPointerMove={(event) => {
          if (grab === undefined) {
            return;
          }
          const from = fractionOf(grab, event.currentTarget);
          const to = fractionOf(event, event.currentTarget);
          dispatch({ type: "pan", by: [to[0] - from[0], to[1] - from[1]] });
          setGrab({ clientX: event.clientX, clientY: event.clientY });
        }}
        onPointerUp={() => {
          setGrab(undefined);
        }}
        onPointerCancel={() => {
          setGrab(undefined);
        }}
        role="img"
        aria-label={figureLabel(figure)}
      >
        <FigureShapes figure={figure} />
      </svg>
      <p className="note">{captionOf(figure)}</p>
    </section>
  );
}
