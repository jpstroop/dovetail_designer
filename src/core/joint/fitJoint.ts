import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { LayoutDefaults } from "../layout/layoutDefaults";
import { layoutDefaults } from "../layout/layoutDefaults";
import { planLayout } from "../layout/layoutPlan";
import type { PinLayout } from "../layout/pinLayout";
import { resolvePins } from "../layout/pinLayout";
import { slopeInset } from "../units/slope";
import { halfTails } from "./halfTails";
import { miterEdgesOf } from "./miterEdges";
import type { JointFrame } from "./jointFrame";
import { jointFrame } from "./jointFrame";
import type { ProudChamfer } from "./proudChamfer";
import { proudChamfer } from "./proudChamfer";

/**
 * A joint's frame with its layout fitted into it, and its proud ends' chamfer with the one
 * suggested for them.
 */
export interface FittedJoint extends ProudChamfer {
  readonly frame: JointFrame;
  readonly layout: PinLayout;
}

/**
 * The layout defaults for a design's joint in its frame, its own frame unless one is given, with
 * each sloped side's inset across the joint's depth and from the baseline to the end of the tail
 * board, proud included, and the joint's end pin rule from `CONFIG.endPins`.
 */
export function jointLayoutDefaults(
  design: SettledDesign,
  frame: JointFrame = jointFrame(design),
): LayoutDefaults {
  return layoutDefaults({
    span: frame.spanEnd - frame.spanStart,
    width: design.width,
    spanStart: frame.spanStart,
    inset: slopeInset(design.slope, design.pinBoard.thickness - frame.tailStart),
    units: design.units,
    pinThickness: design.pinBoard.thickness,
    cutInset: slopeInset(design.slope, design.pinBoard.thickness - frame.tailStart + frame.proud),
    halfTails: halfTails(design.joint),
    miterEdges: miterEdgesOf(design.joint),
    endPins: CONFIG.endPins[design.joint.type],
  });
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
    {
      start: frame.spanStart,
      end: frame.spanEnd,
      inset: defaults.inset,
      cutInset: defaults.cutInset,
    },
    design.units,
  );
  return { frame, layout, ...proudChamfer(design, layout) };
}
