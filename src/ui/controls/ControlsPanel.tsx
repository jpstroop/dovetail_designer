import type { JSX } from "react";
import type { FieldPath } from "../../core/document/fieldPath";
import { failsWithin } from "../../core/problem";
import { BoardFields } from "./BoardFields";
import { FoldingSection } from "../FoldingSection";
import type { DesignFieldsProps } from "./designFieldsProps";
import { JointControls } from "./JointControls";
import { LayoutControls } from "./LayoutControls";
import { ProudFields } from "./SizeFields";
import { SlopeField } from "./SizeFields";
import { UnitsField } from "./SizeFields";
import { WidthField } from "./SizeFields";

const SIZE_FIELDS: ReadonlyArray<FieldPath> = ["width", "slope", "proud", "chamfer"];

const BOARD_FIELDS: ReadonlyArray<FieldPath> = ["tail_board", "pin_board"];

/**
 * Every field of the design, applied as it changes, in panels that open and close: joint, size,
 * boards and layout. The proud and chamfer are left out for a mitered half-blind or secret mitered
 * joint, where nothing stands proud. A problem shows beside the field it names, opening its panel.
 */
export function ControlsPanel({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <aside className="controls" aria-label="Controls">
      <JointControls
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
      <FoldingSection title="Size" failing={failsWithin(evaluation, SIZE_FIELDS)}>
        <UnitsField design={design} onChange={onChange} />
        <WidthField design={design} evaluation={evaluation} onChange={onChange} />
        <SlopeField
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
        />
        <ProudFields
          design={design}
          suggestions={suggestions}
          evaluation={evaluation}
          onChange={onChange}
          chamferRule="keptWhileSet"
        />
      </FoldingSection>
      <FoldingSection title="Boards" failing={failsWithin(evaluation, BOARD_FIELDS)}>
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
      </FoldingSection>
      <LayoutControls
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
      />
    </aside>
  );
}
