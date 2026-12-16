import { attempt } from "dtaw-common/core";
import { checkDesign } from "./design/checkDesign";
import type { Design } from "./design/design";
import type { SettledDesign } from "./design/design";
import { DesignError } from "./design/designError";
import type { FieldPath } from "./document/fieldPath";
import type { DrawingPlans } from "./drawing/drawingPlans";
import { drawingPlans } from "./drawing/drawingPlans";
import { usualFontSize } from "./drawing/dimensionPlan";
import type { Corner } from "./geometry/corner";
import { buildCorner } from "./geometry/corner";
import type { FittedJoint } from "./joint/fitJoint";
import { fitJoint } from "./joint/fitJoint";
import type { JointSections } from "./joint/jointSections";
import { jointSections } from "./joint/jointSections";
import type { Summary } from "./summary";
import { summarize } from "./summary";

/** Everything drawn from a design that works. */
export interface Fitted extends FittedJoint, DrawingPlans {
  readonly kind: "fitted";
  /** The design with its defaults filled in. */
  readonly design: SettledDesign;
  readonly sections: JointSections;
  readonly summary: Summary;
  readonly corner: Corner;
}

/** A design that doesn't work, and why, for the user. */
export interface Failed {
  readonly kind: "failed";
  readonly message: string;
  /** The field at fault, when there is one. */
  readonly field: FieldPath | undefined;
}

/** The outcome of evaluating a design. */
export type Evaluation = Fitted | Failed;

function fit(design: Design): Fitted {
  const settled = checkDesign(design);
  const joint = fitJoint(settled);
  const sections = jointSections(settled, joint.frame, joint.layout);
  return {
    kind: "fitted",
    ...joint,
    ...drawingPlans(settled, joint, sections, usualFontSize(settled.width)),
    design: settled,
    sections,
    summary: summarize(settled, joint),
    corner: buildCorner(settled, joint, sections),
  };
}

/**
 * Checks a design, fits its joint and works out everything drawn from it, or says why it doesn't
 * work: a field out of range, a rule between fields broken, a layout that doesn't fit or a
 * chamfer too big for the proud ends.
 */
export function evaluate(design: Design): Evaluation {
  const result = attempt(() => fit(design), DesignError);
  if (result instanceof DesignError) {
    return { kind: "failed", message: result.message, field: result.field };
  }
  return result;
}
