import type { SettledDesign } from "../design/design";
import type { LayoutDefaults } from "../layout/layoutDefaults";
import { layoutDefaults } from "../layout/layoutDefaults";
import { planLayout } from "../layout/layoutPlan";
import type { PinLayout } from "../layout/pinLayout";
import { resolvePins } from "../layout/pinLayout";
import { slopeInset } from "../units/slope";
import { halfTails } from "./halfTails";
import { miterEdgesOf } from "./halfTails";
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
 * The layout defaults for a design's joint in its frame, with each sloped side's inset from the
 * baseline to the end of the tail board, proud included.
 */
export function jointLayoutDefaults(design: SettledDesign, frame: JointFrame): LayoutDefaults {
  return layoutDefaults(
    frame.spanEnd - frame.spanStart,
    design.pinBoard.thickness,
    slopeInset(design.slope, design.pinBoard.thickness - frame.tailStart + frame.tailProud),
    design.units,
    halfTails(design.joint),
    frame.endMiter,
    miterEdgesOf(design.joint),
  );
}

/**
 * Works out a design's frame, fits its layout into it and sizes the chamfer. Throws a
 * {@link DesignError} when the layout doesn't fit or a given chamfer is too big.
 */
export function fitJoint(design: SettledDesign): FittedJoint {
  const frame = jointFrame(design);
  const defaults = jointLayoutDefaults(design, frame);
  const layout = resolvePins(
    planLayout(design.layout, defaults),
    frame.spanStart,
    frame.spanEnd,
    slopeInset(design.slope, design.pinBoard.thickness - frame.tailStart),
    defaults.cutInset,
    design.units,
  );
  return { frame, layout, chamfer: proudChamfer(design, frame, layout) };
}
