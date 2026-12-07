import type { JSX } from "react";
import { hasMiter } from "../../core/joint/joint";
import { BoardFields } from "../controls/BoardFields";
import { SharedThicknessField } from "../controls/BoardFields";
import type { DesignFieldsProps } from "../controls/fieldContext";
import { SlopeField } from "../controls/SizeFields";
import { UnitsField } from "../controls/SizeFields";
import { WidthField } from "../controls/SizeFields";

/**
 * The wizard's second screen: units, width, each board's thickness and wood, and the slope. A
 * joint with a miter takes one thickness for both boards.
 */
export function SizeScreen(props: DesignFieldsProps): JSX.Element {
  const shared = hasMiter(props.design.joint);
  return (
    <>
      <UnitsField {...props} />
      <WidthField {...props} />
      {shared && <SharedThicknessField {...props} />}
      <BoardFields role="tail" thickness={!shared} {...props} />
      <BoardFields role="pin" thickness={!shared} {...props} />
      <SlopeField {...props} />
    </>
  );
}
