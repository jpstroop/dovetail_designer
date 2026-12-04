import { millimetersPer } from "../units/length";
import { plainNumber } from "../units/length";
import type { Design } from "./design";

/**
 * A file name for a design, after its joint, layout and width: `half-blind-london-6in.json`, or
 * `mitered-half-tail-even-6in.json` for a mitered joint with half tails beside the miters.
 */
export function designFileName(design: Design): string {
  const width = plainNumber(design.width / millimetersPer(design.units));
  const half = design.joint.type === "mitered" && design.joint.miterStyle === "half_tail";
  const joint = half ? "mitered-half-tail" : design.joint.type.replace("_", "-");
  return `${joint}-${design.layout.type}-${width}${design.units}.json`;
}
