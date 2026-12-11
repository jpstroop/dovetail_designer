import type { JSX } from "react";
import { hasMiter } from "../../core/joint/joint";
import { BoardFields } from "../controls/BoardFields";
import { BoardWoodField } from "../controls/BoardFields";
import { SharedThicknessField } from "../controls/BoardFields";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { SlopeField } from "../controls/SizeFields";
import { UnitsField } from "../controls/SizeFields";
import { WidthField } from "../controls/SizeFields";

/**
 * The wizard's second screen: units, width, each board's thickness and wood, and the slope. A
 * joint with a miter takes one thickness for both boards.
 */
export function SizeScreen({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <>
      <UnitsField design={design} onChange={onChange} />
      <WidthField design={design} evaluation={evaluation} onChange={onChange} />
      {hasMiter(design.joint) ? (
        <>
          <SharedThicknessField
            design={design}
            suggestions={suggestions}
            evaluation={evaluation}
            onChange={onChange}
          />
          <BoardWoodField
            role="tail"
            design={design}
            suggestions={suggestions}
            onChange={onChange}
          />
          <BoardWoodField
            role="pin"
            design={design}
            suggestions={suggestions}
            onChange={onChange}
          />
        </>
      ) : (
        <>
          <BoardFields
            role="tail"
            design={design}
            suggestions={suggestions}
            evaluation={evaluation}
            onChange={onChange}
          />
          <BoardFields
            role="pin"
            design={design}
            suggestions={suggestions}
            evaluation={evaluation}
            onChange={onChange}
          />
        </>
      )}
      <SlopeField
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
    </>
  );
}
