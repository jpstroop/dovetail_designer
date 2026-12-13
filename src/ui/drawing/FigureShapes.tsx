import type { JSX } from "react";
import type { LayoutFigure } from "./layoutFigure";
import type { Marks } from "./marks";
import { EMPTY_MARKS } from "./marks";
import { UI } from "../uiConfig";

const {
  outlineWidth: OUTLINE_WIDTH,
  hatchWidth: HATCH_WIDTH,
  hiddenDashes: HIDDEN_DASHES,
  slopedLighten: SLOPED_LIGHTEN,
} = UI.figure;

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
          className={label.onWood ? "mark-text on-wood" : "mark-text"}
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
      <g className="tail-board" fill={figure.tailColor} strokeWidth={OUTLINE_WIDTH}>
        {figure.tails.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </g>
      <g className="pin-board" fill={figure.pinColor} strokeWidth={OUTLINE_WIDTH}>
        {figure.pins.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </g>
      {figure.dotted.length > 0 && (
        <g className="pin-area">
          {figure.dotted.map((d, index) => (
            <path
              key={index}
              className="pin-outline"
              d={d}
              fill="none"
              strokeWidth={OUTLINE_WIDTH}
            />
          ))}
          <path className="stipple" d={figure.dots} />
          {figure.lapLabels.length > 0 && (
            <MarksGroup
              className="lap-labels"
              marks={{ ...EMPTY_MARKS, labels: figure.lapLabels }}
              figure={figure}
            />
          )}
        </g>
      )}
      {figure.hiddenLines !== "" && (
        <g className="hidden-lines" fill="none" strokeWidth={OUTLINE_WIDTH}>
          <path className="hidden-backing" d={figure.hiddenLines} />
          <path className="hidden-dashes" d={figure.hiddenLines} strokeDasharray={HIDDEN_DASHES} />
        </g>
      )}
      {figure.hatched.length > 0 && (
        <g className="sloped">
          {figure.hatched.map((d, index) => (
            <path key={index} className="sloped-face" d={d} fillOpacity={SLOPED_LIGHTEN} />
          ))}
          <path className="hatching" d={figure.hatching} fill="none" strokeWidth={HATCH_WIDTH} />
        </g>
      )}
      {figure.titles.length > 0 && (
        <MarksGroup
          className="view-titles"
          marks={{ ...EMPTY_MARKS, labels: figure.titles }}
          figure={figure}
        />
      )}
      {figure.marking !== "none" && (
        <MarksGroup className={figure.marking} marks={figure.marks} figure={figure} />
      )}
    </>
  );
}
