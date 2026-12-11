import type { JSX } from "react";
import { useId } from "react";
import { useMemo } from "react";
import type { Design } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { evaluate } from "../../core/evaluate";
import { ControlsPanel } from "../controls/ControlsPanel";
import { LayoutDrawing } from "../drawing/LayoutDrawing";
import type { Marking } from "../drawing/layoutFigure";
import { layoutFigure } from "../drawing/layoutFigure";
import { PrintTemplate } from "../export/PrintTemplate";
import { generalProblem } from "../problem";
import { useLastFitted } from "../state/lastFitted";
import { PinTable } from "../summary/PinTable";
import { CornerView } from "../view3d/CornerView";

/**
 * A design's views and controls: the 3D view, the dimensioned layout and the pin and tail table
 * beside the controls, every view derived from the design through the core, and the printed
 * template. While the design doesn't work, the last views that did are dimmed under its problem.
 * `shown` counts the designs opened, so one opened later never shows another's joint.
 */
export function Workspace({
  design,
  shown,
  marking,
  onChange,
  onMarking,
}: {
  readonly design: Design;
  readonly shown: number;
  readonly marking: Marking;
  readonly onChange: (design: Design) => void;
  readonly onMarking: (marking: Marking) => void;
}): JSX.Element {
  const pinsHeading = useId();
  const evaluation = useMemo(() => evaluate(design), [design]);
  const offered = useMemo(() => suggestions(design), [design]);
  const fitted = useLastFitted(evaluation, shown);
  const figure = useMemo(
    () =>
      fitted === undefined ? undefined : layoutFigure(fitted.view, fitted.dimensions, marking),
    [fitted, marking],
  );
  const works = evaluation.kind === "fitted";
  const problem = generalProblem(evaluation);
  return (
    <>
      <div className="workspace">
        <main className={works ? "views" : "views stale"}>
          {fitted === undefined || figure === undefined ? (
            <div className="panel empty">
              <p>Nothing to show until the design works.</p>
              {problem !== undefined && (
                <p className="problem" role="alert">
                  {problem}
                </p>
              )}
            </div>
          ) : (
            <>
              <CornerView corner={fitted.corner} problem={problem} />
              <LayoutDrawing figure={figure} printable={works} onMarking={onMarking} />
              <section className="panel" aria-labelledby={pinsHeading}>
                <h2 id={pinsHeading} className="heading">
                  Pins and tails
                </h2>
                <PinTable summary={fitted.summary} units={fitted.design.units} />
              </section>
            </>
          )}
        </main>
        <ControlsPanel
          design={design}
          suggestions={offered}
          evaluation={evaluation}
          onChange={onChange}
        />
      </div>
      {fitted !== undefined && figure !== undefined && (
        <PrintTemplate figure={figure} lines={fitted.summary.lines} units={fitted.design.units} />
      )}
    </>
  );
}
