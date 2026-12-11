import type { JSX } from "react";
import { useMemo } from "react";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { LayoutFields } from "../controls/LayoutControls";
import { layoutFigure } from "../drawing/layoutFigure";
import { LayoutPreview } from "../drawing/LayoutPreview";
import { capitalize } from "../capitalize";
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
  const shown = useMemo(
    () =>
      evaluation.kind === "fitted"
        ? layoutFigure(evaluation.view, evaluation.dimensions, "dimensions")
        : capitalize(evaluation.message),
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
        {typeof shown === "string" ? (
          <ProblemText text={`This design doesn’t work yet: ${shown}.`} />
        ) : (
          <LayoutPreview figure={shown} />
        )}
      </div>
    </div>
  );
}
