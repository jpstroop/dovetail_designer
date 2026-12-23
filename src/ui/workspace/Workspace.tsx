import type { JSX } from "react";
import { useMemo } from "react";
import { usePhoneScreen } from "dtaw-common";
import type { Design } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { evaluate } from "../../core/evaluate";
import { ControlsPanel } from "../controls/ControlsPanel";
import { LayoutDrawing } from "../drawing/LayoutDrawing";
import type { Marking } from "../../core/drawing/marks";
import { layoutFigure } from "../../core/drawing/layoutFigure";
import { PrintTemplate } from "../export/PrintTemplate";
import { generalProblem } from "../../core/problem";
import { useLastFitted } from "../state/lastFitted";
import { PinTable } from "../summary/PinTable";
import { CornerView } from "../view3d/CornerView";
import { FoldingSection } from "../FoldingSection";
import { ProblemText } from "../ProblemText";

/**
 * A design's views and controls: the 3D view, the dimensioned layout and the pin and tail table
 * beside the controls, each folding from its heading, every view derived from the design through
 * the core, and the printed template. On a phone's screen the controls come straight after the 3D
 * view, ahead of the layout and the table; turning the phone moves the sections as they are,
 * keeping what each shows. While the design doesn't work, the last views that did are dimmed under
 * its problem. `shown` counts the designs opened, so one opened later never shows another's joint.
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
  const evaluation = useMemo(() => evaluate(design), [design]);
  const offered = useMemo(() => suggestions(design, evaluation), [design, evaluation]);
  const fitted = useLastFitted(evaluation, shown);
  const figure = useMemo(
    () => (fitted === undefined ? undefined : layoutFigure(fitted, marking)),
    [fitted, marking],
  );
  const works = evaluation.kind === "fitted";
  const problem = generalProblem(evaluation);
  const phone = usePhoneScreen();
  const controls = (
    <ControlsPanel
      key="controls"
      design={design}
      suggestions={offered}
      evaluation={evaluation}
      onChange={onChange}
    />
  );
  const sections = (): ReadonlyArray<JSX.Element> => {
    if (fitted === undefined || figure === undefined) {
      return [
        <div key="empty" className="dtaw-panel empty">
          <p>Nothing to show until the design works.</p>
          <ProblemText text={problem} />
        </div>,
        controls,
      ];
    }
    const view = <CornerView key="view" corner={fitted.corner} problem={problem} />;
    const layout = [
      <LayoutDrawing key="drawing" figure={figure} printable={works} onMarking={onMarking} />,
      <FoldingSection key="table" title="Pins and tails">
        <PinTable summary={fitted.summary} units={fitted.design.units} />
      </FoldingSection>,
    ];
    return phone ? [view, controls, ...layout] : [view, ...layout, controls];
  };
  return (
    <>
      <main className="workspace">
        <div className={works ? "sections" : "sections stale"}>{sections()}</div>
      </main>
      {fitted !== undefined && <PrintTemplate fitted={fitted} marking={marking} />}
    </>
  );
}
