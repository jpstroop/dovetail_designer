import type { JSX } from "react";
import { useRef } from "react";
import type { Segment } from "../controls/Segmented";
import { Segmented } from "../controls/Segmented";
import { FigureShapes } from "./FigureShapes";
import { viewBoxOf } from "./FigureShapes";
import type { LayoutFigure } from "./layoutFigure";
import type { Marking } from "./layoutFigure";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const MARKINGS: ReadonlyArray<Segment<Marking>> = [
  { value: "none", label: "None" },
  { value: "dimensions", label: "Dimensions" },
  { value: "distances", label: "Distances from the top edge" },
];

/**
 * The layout of the tail board's outside face, or for a joint hidden on both faces, of the joint
 * inside the laps, as marked on the rebated ends, with a choice of marking it with nothing, its
 * dimensions or the running distances from the top edge. Its heading is a button that scrolls the
 * layout into view, smoothly unless reduced motion is asked for.
 */
export function LayoutDrawing({
  figure,
  onMarking,
}: {
  readonly figure: LayoutFigure;
  readonly onMarking: (marking: Marking) => void;
}): JSX.Element {
  const section = useRef<HTMLElement>(null);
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
        <Segmented label="Show" options={MARKINGS} value={figure.marking} onChange={onMarking} />
      </div>
      <svg
        className="layout-svg"
        viewBox={viewBoxOf(figure)}
        role="img"
        aria-label={
          figure.hidden
            ? "Layout of the joint inside the laps"
            : "Layout of the tail board’s outside face"
        }
      >
        <FigureShapes figure={figure} />
      </svg>
      <p className="note">
        {figure.hidden
          ? "The joint is hidden on both faces. This is what you mark out after rebating both " +
            "ends: the pins on the pin board’s end, and the tails on the tail board’s inside " +
            "face, where they read top for bottom. The pin board’s lap is at the right, and " +
            "each edge is mitered through up to the first pin."
          : "The tail board’s outside face, with the pin board’s end grain beside it."}
      </p>
    </section>
  );
}
