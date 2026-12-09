import type { JSX } from "react";
import type { ViewName } from "../../core/drawing/jointViews";
import type { Box } from "./layoutFigure";
import type { LayoutFigure } from "./layoutFigure";
import type { Marks } from "./layoutFigure";

const OUTLINE_WIDTH = 0.2;
const HATCH_WIDTH = 0.12;
const HIDDEN_DASHES = "1 0.6";
const SLOPED_LIGHTEN = 0.55;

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
      {figure.dotted.length > 0 && (
        <g className="pin-area">
          {figure.dotted.map((d, index) => (
            <path key={index} d={d} fill="none" stroke="#000000" strokeWidth={OUTLINE_WIDTH} />
          ))}
          <path className="stipple" d={figure.dots} fill="#000000" />
          {figure.lapLabels.length > 0 && (
            <MarksGroup
              className="lap-labels"
              marks={{ lines: [], arrows: [], labels: figure.lapLabels }}
              figure={figure}
            />
          )}
        </g>
      )}
      {figure.hiddenLines !== "" && (
        <g className="hidden-lines" fill="none" strokeWidth={OUTLINE_WIDTH}>
          <path d={figure.hiddenLines} stroke="#ffffff" />
          <path d={figure.hiddenLines} stroke="#000000" strokeDasharray={HIDDEN_DASHES} />
        </g>
      )}
      {figure.hatched.length > 0 && (
        <g className="sloped">
          {figure.hatched.map((d, index) => (
            <path key={index} d={d} fill="#ffffff" fillOpacity={SLOPED_LIGHTEN} />
          ))}
          <path
            className="hatching"
            d={figure.hatching}
            fill="none"
            stroke="#000000"
            strokeWidth={HATCH_WIDTH}
          />
        </g>
      )}
      {figure.titles.length > 0 && (
        <MarksGroup
          className="view-titles"
          marks={{ lines: [], arrows: [], labels: figure.titles }}
          figure={figure}
        />
      )}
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

function viewPhrase(view: ViewName): ReadonlyArray<string> {
  switch (view) {
    case "face":
      return ["the tail board’s outside face"];
    case "inside":
      return ["the tail board’s inside face"];
    case "pin_end":
      return ["the pin board’s end"];
    case "rebated":
      return ["the rebated ends"];
    case "top_end":
      return ["both ends"];
    case "bottom_end":
      return [];
  }
}

/** Items as a list in prose, the last after `and`, with a comma before it when `serial`. */
export function listed(items: ReadonlyArray<string>, serial: boolean): string {
  return items.join(", ").replace(/, ([^,]+)$/, serial ? ", and $1" : " and $1");
}

/** What a layout figure shows, for its accessible name. */
export function figureLabel(figure: LayoutFigure): string {
  return `Layout of ${listed(figure.views.flatMap(viewPhrase), false)}`;
}
