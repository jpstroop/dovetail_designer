import type { JSX } from "react";
import type { Segment } from "dtaw-common";
import { usePhoneScreen } from "dtaw-common";
import { LabeledSegmented } from "../controls/LabeledSegmented";
import { FoldingSection } from "../FoldingSection";
import { FigureShapes } from "./FigureShapes";
import { useZoomGestures } from "./useZoomGestures";
import { ZoomButtons } from "./ZoomButtons";
import { figureLabel } from "../../core/drawing/figureText";
import { figureCaption } from "../../core/drawing/figureText";
import { viewBoxOf } from "../../core/drawing/figureBounds";
import type { LayoutFigure } from "../../core/drawing/layoutFigure";
import type { Marking } from "../../core/drawing/marks";
import { MARKING_LABELS } from "../../core/drawing/marks";
import { MARKINGS } from "../../core/drawing/marks";
import { isFit } from "./zoom";
import { zoomBox } from "./zoom";

const MARKING_CHOICES: ReadonlyArray<Segment<Marking>> = MARKINGS.map((value) => ({
  value,
  label: MARKING_LABELS[value],
}));

/**
 * The layout of the tail board's outside face, or for a joint hidden on both faces, of the joint
 * inside the laps, as marked on the rebated ends, with a choice of marking it with nothing, its
 * dimensions or the running distances from the top edge. Its heading folds it away with its tools,
 * and reads "Layout drawing" on a phone's screen, where it comes right under the Layout controls,
 * and "Layout" on a wider one, where its tools sit beside it. It zooms with its buttons, the + and −
 * keys, a double-click, a pinch or Ctrl-scroll toward the pointer, and pans by dragging when zoomed
 * in. The zoom is relative to the figure, so it stays when the figure changes. Print prints the
 * layout on one page.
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
  const phone = usePhoneScreen();

  return (
    <FoldingSection
      title={phone ? "Layout drawing" : "Layout"}
      label="Layout drawing"
      className="drawing"
      tools={
        <>
          <LabeledSegmented
            label="Show"
            choices={MARKING_CHOICES}
            value={figure.marking}
            onChange={({ value }) => {
              onMarking(value);
            }}
          />
          <ZoomButtons zoom={zoom} onStep={step} />
          <button
            type="button"
            className="dtaw-button"
            title="Print the layout on one page"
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
