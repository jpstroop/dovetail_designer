import type { SettledDesign } from "../design/design";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import type { DimensionPlan } from "./dimensionPlan";
import { dimensionPlan } from "./dimensionPlan";
import { pinEndLines } from "./lapNote";
import type { LayoutView } from "./layoutView";
import { layoutView } from "./layoutView";
import { usualReach } from "./layoutView";
import type { RulerPlan } from "./rulerPlan";
import { rulerPlan } from "./rulerPlan";

/** The layout drawing's views and markings, spaced to suit one text height. */
export interface DrawingPlans {
  readonly view: LayoutView;
  readonly dimensions: DimensionPlan;
  readonly ruler: RulerPlan;
}

/** Plans a fitted joint's layout drawing with text `fontSize` millimeters high. */
export function drawingPlans(
  design: SettledDesign,
  joint: FittedJoint,
  sections: JointSections,
  fontSize: number,
): DrawingPlans {
  const dimensions = dimensionPlan(design, joint, fontSize);
  const reach = usualReach(design, fontSize);
  const lines = pinEndLines(sections.pins);
  return {
    view: layoutView(design, joint.frame, sections, reach, fontSize, lines),
    dimensions,
    ruler: rulerPlan(design, joint, sections, dimensions),
  };
}
