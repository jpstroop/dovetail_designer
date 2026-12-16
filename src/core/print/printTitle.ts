import type { Joint } from "../joint/joint";
import { keptMiterStyle } from "../joint/joint";
import { miterStyleOf } from "../joint/joint";
import { millimetersPer } from "../units/length";
import { plainNumber } from "../units/length";
import type { Design } from "../design/design";

function otherStyle(joint: Joint): ReadonlyArray<string> {
  if (joint.type !== "mitered") {
    return [];
  }
  const style = keptMiterStyle(miterStyleOf(joint));
  return style === undefined ? [] : [style];
}

/**
 * The title of a design's printed layout, which browsers use to name a saved PDF, after its joint,
 * layout and width: `half-blind-even-6in-layout`, or `mitered-half-tail-even-6in-layout` for a
 * mitered joint with half tails beside the miters.
 */
export function printTitle(design: Design): string {
  const width = plainNumber(design.width / millimetersPer(design.units));
  const { joint } = design;
  const name = [joint.type, ...otherStyle(joint)]
    .map((part) => part.replaceAll("_", "-"))
    .join("-");
  return `${name}-${design.layout.type}-${width}${design.units}-layout`;
}
