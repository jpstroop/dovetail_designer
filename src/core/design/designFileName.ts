import type { AnyMiteredJoint } from "../joint/joint";
import { hasMiter } from "../joint/joint";
import { defaultMiterStyle } from "../joint/joint";
import { miterStyleOf } from "../joint/joint";
import { millimetersPer } from "../units/length";
import { plainNumber } from "../units/length";
import type { Design } from "./design";

function otherStyle(joint: AnyMiteredJoint): ReadonlyArray<string> {
  const style = miterStyleOf(joint);
  return style === defaultMiterStyle(joint.type) ? [] : [style];
}

/**
 * A file name for a design, after its joint, layout and width: `half-blind-london-6in.json`, or
 * `mitered-half-tail-even-6in.json` for a joint whose miter style isn't its default, such as a
 * mitered joint with half tails beside the miters.
 */
export function designFileName(design: Design): string {
  const width = plainNumber(design.width / millimetersPer(design.units));
  const { joint } = design;
  const name = [joint.type, ...(hasMiter(joint) ? otherStyle(joint) : [])]
    .map((part) => part.replaceAll("_", "-"))
    .join("-");
  return `${name}-${design.layout.type}-${width}${design.units}.json`;
}
