import type { JSX } from "react";
import { useRef } from "react";
import { UI } from "../uiConfig";
import { MARKING_CHOICES } from "../controls/labels";
import { Segmented } from "../controls/Segmented";
import { FigureShapes } from "./FigureShapes";
import { useZoomGestures } from "./useZoomGestures";
import { ZoomButtons } from "./ZoomButtons";
import { figureLabel } from "./figureText";
import { figureCaption } from "./figureText";
import { viewBoxOf } from "./figureBounds";
import type { LayoutFigure } from "./layoutFigure";
import type { Marking } from "./marks";
import { isFit } from "./zoom";
import { zoomBox } from "./zoom";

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
  const { box } = figure;
  const { zoom, dragging, step, attach, handlers } = useZoomGestures(box.width / box.height);
  const fit = isFit(zoom);

  return (
    <section ref={section} className="dtaw-panel drawing" aria-label="Layout drawing">
      <div className="bar">
        <h2 className="dtaw-heading">
          <button
            type="button"
            className="heading-button"
            title="Scroll to the layout"
            onClick={() => {
              const still = window.matchMedia(UI.reducedMotion).matches;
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
          <Segmented
            label="Show"
            options={MARKING_CHOICES}
            value={figure.marking}
            onChange={onMarking}
          />
          <ZoomButtons zoom={zoom} onStep={step} />
          <button
            type="button"
            className="dtaw-button"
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
        ref={attach}
        className={`layout-svg${fit ? "" : dragging ? " zoomed dragging" : " zoomed"}`}
        viewBox={viewBoxOf(zoomBox(box, zoom))}
        tabIndex={0}
        {...handlers}
        role="img"
        aria-label={figureLabel(figure)}
      >
        <FigureShapes figure={figure} />
      </svg>
      <p className="dtaw-note">{figureCaption(figure)}</p>
    </section>
  );
}
