import type { JSX } from "react";
import { UI } from "../uiConfig";
import type { Segment } from "../controls/Segmented";
import { Segmented } from "../controls/Segmented";
import { FoldingSection } from "../FoldingSection";
import { FigureShapes } from "./FigureShapes";
import { useZoomGestures } from "./useZoomGestures";
import { ZoomButtons } from "./ZoomButtons";
import { figureLabel } from "../../core/drawing/figureText";
import { figureCaption } from "../../core/drawing/figureText";
import { viewBoxOf } from "../../core/drawing/figureBounds";
import type { LayoutFigure } from "../../core/drawing/layoutFigure";
import type { Marking } from "../../core/drawing/marks";
import { isFit } from "./zoom";
import { zoomBox } from "./zoom";

const MARKING_CHOICES: ReadonlyArray<Segment<Marking>> = [
  { value: "none", label: "None" },
  { value: "dimensions", label: "Dimensions" },
  { value: "distances", label: "Distances from the top edge" },
  { value: "ruler", label: "Diagonal ruler" },
];

/**
 * The layout of the tail board's outside face, or for a joint hidden on both faces, of the joint
 * inside the laps, as marked on the rebated ends, with a choice of marking it with nothing, its
 * dimensions or the running distances from the top edge. Its heading folds it away with its tools,
 * and it starts folded on a phone, so the controls come sooner. It zooms with its buttons, the +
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
  const { box } = figure;
  const { zoom, dragging, step, attach, handlers } = useZoomGestures(box.width / box.height);
  const fit = isFit(zoom);

  return (
    <FoldingSection
      title="Layout"
      label="Layout drawing"
      className="drawing"
      foldedOn={UI.phone}
      tools={
        <>
          <Segmented
            label="Show"
            options={MARKING_CHOICES}
            value={figure.marking}
            onChange={({ value }) => {
              onMarking(value);
            }}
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
        </>
      }
    >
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
    </FoldingSection>
  );
}
