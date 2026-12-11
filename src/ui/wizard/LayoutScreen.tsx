import type { JSX } from "react";
import { useMemo } from "react";
import type { DesignFieldsProps } from "../controls/designFields";
import { LayoutFields } from "../controls/LayoutControls";
import { layoutFigure } from "../drawing/layoutFigure";
import { LayoutPreview } from "../drawing/LayoutPreview";
import { capitalize } from "../capitalize";
import { ProblemText } from "../ProblemText";

/**
 * The wizard's third screen: the layout's fields beside a drawing of the layout as it stands, or,
 * while the design doesn't work, why not.
 */
export function LayoutScreen(props: DesignFieldsProps): JSX.Element {
  const { evaluation } = props;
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
        <LayoutFields {...props} />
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
