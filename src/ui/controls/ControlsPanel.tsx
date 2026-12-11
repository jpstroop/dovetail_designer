import type { JSX } from "react";
import type { FieldPath } from "../../core/document/fieldPath";
import { failsWithin } from "../problem";
import { BoardFields } from "./BoardFields";
import { ControlSection } from "./ControlSection";
import type { DesignFieldsProps } from "./fieldContext";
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
export function ControlsPanel(props: DesignFieldsProps): JSX.Element {
  const { evaluation } = props;
  return (
    <aside className="controls" aria-label="Controls">
      <JointControls {...props} />
      <ControlSection id="size" title="Size" failing={failsWithin(evaluation, SIZE_FIELDS)}>
        <UnitsField {...props} />
        <WidthField {...props} />
        <SlopeField {...props} />
        <ProudFields {...props} />
      </ControlSection>
      <ControlSection id="boards" title="Boards" failing={failsWithin(evaluation, BOARD_FIELDS)}>
        <BoardFields role="tail" {...props} />
        <BoardFields role="pin" {...props} />
      </ControlSection>
      <LayoutControls {...props} />
    </aside>
  );
}
