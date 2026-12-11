import type { JSX } from "react";
import type { Zoom } from "./zoom";
import type { ZoomStep } from "./zoom";
import { isClosest } from "./zoom";
import { isFit } from "./zoom";

interface ZoomButton {
  readonly type: ZoomStep;
  readonly text: string;
  readonly label: string | undefined;
  readonly title: string;
  readonly className: string;
}

const ZOOM_BUTTONS: ReadonlyArray<ZoomButton> = [
  {
    type: "in",
    text: "+",
    label: "Zoom in",
    title: "Zoom in",
    className: "dtaw-button zoom-button",
  },
  {
    type: "out",
    text: "−",
    label: "Zoom out",
    title: "Zoom out",
    className: "dtaw-button zoom-button",
  },
  {
    type: "fit",
    text: "Fit",
    label: undefined,
    title: "Fit the whole layout",
    className: "dtaw-button",
  },
];

/**
 * Buttons that zoom a drawing in, out and back to fit: zooming in is off when the zoom is as close
 * as it goes, and the others when the whole drawing shows.
 */
export function ZoomButtons({
  zoom,
  onStep,
}: {
  readonly zoom: Zoom;
  readonly onStep: (step: ZoomStep) => void;
}): JSX.Element {
  const fit = isFit(zoom);
  return (
    <div className="actions" role="group" aria-label="Zoom">
      {ZOOM_BUTTONS.map(({ type, text, label, title, className }) => (
        <button
          key={type}
          type="button"
          className={className}
          aria-label={label}
          title={title}
          disabled={type === "in" ? isClosest(zoom) : fit}
          onClick={() => {
            onStep(type);
          }}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
