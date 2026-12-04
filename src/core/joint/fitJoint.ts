import type { SettledDesign } from "../design/design";
import { layoutDefaults } from "../layout/layoutDefaults";
import { planLayout } from "../layout/layoutPlan";
import type { PinLayout } from "../layout/pinLayout";
import { resolvePins } from "../layout/pinLayout";
import { slopeInset } from "../units/slope";
import { halfTails } from "./halfTails";
import type { JointFrame } from "./jointFrame";
import { jointFrame } from "./jointFrame";
import { proudChamfer } from "./proudChamfer";

/** A joint's frame with its layout fitted into it and its proud ends' chamfer. */
export interface FittedJoint {
  readonly frame: JointFrame;
  readonly layout: PinLayout;
  readonly chamfer: number;
}

/**
 * Works out a design's frame, fits its layout into it and sizes the chamfer. Throws a
 * {@link DesignError} when the layout doesn't fit or a given chamfer is too big.
 */
export function fitJoint(design: SettledDesign): FittedJoint {
  const frame = jointFrame(design);
  const depth = design.pinBoard.thickness - frame.tailStart;
  const span = frame.spanEnd - frame.spanStart;
  const defaults = layoutDefaults(
    span,
    design.pinBoard.thickness,
    design.units,
    halfTails(design.joint),
  );
  const layout = resolvePins(
    planLayout(design.layout, defaults),
    frame.spanStart,
    frame.spanEnd,
    slopeInset(design.slope, depth),
    slopeInset(design.slope, depth + frame.tailProud),
    design.units,
  );
  return { frame, layout, chamfer: proudChamfer(design, frame, layout) };
}
