import type { JSX } from "react";
import { useMemo } from "react";
import { layoutFigure } from "../../core/drawing/layoutFigure";
import { layoutProblem } from "../../core/wizard/wizardScreens";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { LayoutFields } from "../controls/LayoutControls";
import { LayoutPreview } from "../drawing/LayoutPreview";
import { ProblemText } from "../ProblemText";

/**
 * The wizard's third screen: the layout's fields beside a drawing of the layout as it stands, or,
 * while the design doesn't work, why not.
 */
export function LayoutScreen({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  const figure = useMemo(
    () => (evaluation.kind === "fitted" ? layoutFigure(evaluation, "dimensions") : undefined),
    [evaluation],
  );
  return (
    <div className="wizard-layout">
      <div className="wizard-fields">
        <LayoutFields
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
        />
      </div>
      <div className="wizard-preview">
        {figure === undefined ? (
          <ProblemText text={layoutProblem(evaluation)} />
        ) : (
          <LayoutPreview figure={figure} />
        )}
      </div>
    </div>
  );
}
