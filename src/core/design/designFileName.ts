import type { Joint } from "../joint/joint";
import { keptMiterStyle } from "../joint/joint";
import { miterStyleOf } from "../joint/joint";
import { millimetersPer } from "../units/length";
import { plainNumber } from "../units/length";
import type { Design } from "./design";

function otherStyle(joint: Joint): ReadonlyArray<string> {
  if (joint.type !== "mitered") {
    return [];
  }
  const style = keptMiterStyle(miterStyleOf(joint));
  return style === undefined ? [] : [style];
}

/**
 * A file name for a design, after its joint, layout and width: `half-blind-even-6in.json`, or
 * `mitered-half-tail-even-6in.json` for a mitered joint with half tails beside the miters.
 */
export function designFileName(design: Design): string {
  const width = plainNumber(design.width / millimetersPer(design.units));
  const { joint } = design;
  const name = [joint.type, ...otherStyle(joint)]
    .map((part) => part.replaceAll("_", "-"))
    .join("-");
  return `${name}-${design.layout.type}-${width}${design.units}.json`;
}
