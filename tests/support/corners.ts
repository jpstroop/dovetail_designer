import type { Design } from "../../src/core/design/design";
import { settle } from "../../src/core/design/design";
import type { Corner } from "../../src/core/geometry/corner";
import { buildCorner } from "../../src/core/geometry/corner";
import type { JointEnd } from "../../src/core/joint/joint";
import type { MiteredHalfBlindJoint } from "../../src/core/joint/joint";
import { JOINT_ENDS } from "../../src/core/joint/joint";
import { withEnd } from "../../src/core/joint/joint";
import { jointSections } from "../../src/core/joint/jointSections";
import { fittedOf } from "./makeDesign";
import { inches } from "./makeDesign";

/** A test design's corner, built from its fitted joint. */
export function cornerOf(design: Design): Corner {
  const settled = settle(design);
  const joint = fittedOf(design);
  return buildCorner(settled, joint, jointSections(settled, joint.frame, joint.layout));
}

function withEnds(top: JointEnd, bottom: JointEnd): MiteredHalfBlindJoint {
  return withEnd(
    withEnd({ type: "mitered_half_blind" }, "top", top, inches(0.75)),
    "bottom",
    bottom,
    inches(0.5),
  );
}

/**
 * A mitered half-blind joint with each pair of ends, any miter 3⁄4″ at the top and 1⁄2″ at the
 * bottom.
 */
export const MITERED_HALF_BLIND: ReadonlyArray<MiteredHalfBlindJoint> = JOINT_ENDS.flatMap((top) =>
  JOINT_ENDS.map((bottom) => withEnds(top, bottom)),
);
