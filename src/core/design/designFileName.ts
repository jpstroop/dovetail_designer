import { millimetersPer } from "../units/length";
import { plainNumber } from "../units/length";
import type { Design } from "./design";

/** A file name for a design, after its joint, layout and width: `half-blind-london-6in.json`. */
export function designFileName(design: Design): string {
  const width = plainNumber(design.width / millimetersPer(design.units));
  const joint = design.joint.type.replace("_", "-");
  return `${joint}-${design.layout.type}-${width}${design.units}.json`;
}
