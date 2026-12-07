import type { JSX } from "react";
import type { Box } from "./layoutFigure";
import type { LayoutFigure } from "./layoutFigure";
import type { Marks } from "./layoutFigure";

const OUTLINE_WIDTH = 0.2;

function MarksGroup({
  className,
  marks,
  figure,
}: {
  readonly className: string;
  readonly marks: Marks;
  readonly figure: LayoutFigure;
}): JSX.Element {
  return (
    <g className={className}>
      {marks.lines.map((d, index) => (
        <path key={`line-${index}`} className="mark-line" d={d} strokeWidth={figure.lineWidth} />
      ))}
      {marks.arrows.map((d, index) => (
        <path key={`arrow-${index}`} className="mark-arrow" d={d} />
      ))}
      {marks.labels.map((label, index) => (
        <text
          key={`label-${index}`}
          className="mark-text"
          transform={`translate(${label.x} ${label.y}) rotate(${label.angle})`}
          textAnchor={label.anchor}
          dy="0.35em"
          fontSize={figure.fontSize}
        >
          {label.text}
        </text>
      ))}
    </g>
  );
}

/** The boards' faces and whichever marks a layout figure shows, for drawing inside an `<svg>`. */
export function FigureShapes({ figure }: { readonly figure: LayoutFigure }): JSX.Element {
  return (
    <>
      <g
        className="tail-board"
        fill={figure.tailColor}
        stroke="#000000"
        strokeWidth={OUTLINE_WIDTH}
      >
        {figure.tails.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </g>
      <g className="pin-board" fill={figure.pinColor} stroke="#000000" strokeWidth={OUTLINE_WIDTH}>
        {figure.pins.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </g>
      {figure.marking !== "none" && (
        <MarksGroup className={figure.marking} marks={figure.marks} figure={figure} />
      )}
    </>
  );
}

/** A box as an SVG view box. */
export function viewBoxOf(box: Box): string {
  return `${box.x} ${box.y} ${box.width} ${box.height}`;
}

/** What a layout figure shows, for its accessible name. */
export function figureLabel(figure: LayoutFigure): string {
  return figure.hidden
    ? "Layout of the joint inside the laps"
    : "Layout of the tail board’s outside face";
}
