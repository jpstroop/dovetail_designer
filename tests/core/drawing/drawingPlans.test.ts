import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { drawingPlans } from "../../../src/core/drawing/drawingPlans";
import { fittedOf } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { newDesign } from "../../../src/core/design/design";
import { jointOfType } from "../../../src/core/design/designOfType";
import { withJoint } from "../../../src/core/design/withJoint";
import { pinEndShift } from "../../../src/core/drawing/viewPlacement";
import { usualReach } from "../../../src/core/drawing/layoutView";
import type { JointType } from "../../../src/core/joint/joint";

const ENDED: ReadonlyArray<JointType> = ["half_blind", "mitered", "mitered_half_blind"];

describe("drawingPlans", () => {
  it("spaces the views, the dimensions and the ruler for one text height, the boards the same", () => {
    const fitted = fittedOf(makeDesign({ joint: secretJoint() }));
    const { design, sections, view, dimensions, ruler } = fitted;
    const { fontSize } = dimensions;
    expect(drawingPlans(design, fitted, sections, fontSize)).toEqual({ view, dimensions, ruler });
    const enlarged = drawingPlans(design, fitted, sections, 2 * fontSize);
    expect(enlarged.dimensions.fontSize).toBe(2 * fontSize);
    expect(enlarged.dimensions.key.step).toBeCloseTo(2 * dimensions.key.step, 9);
    expect(enlarged.ruler.readings).toEqual(ruler.readings);
    expect(enlarged.view.dotted).toEqual(view.dotted);
    const top = design.width;
    const titleAbove = (plans: Pick<typeof fitted, "view">): number =>
      (plans.view.titles[0]?.position[1] ?? Number.NaN) - top;
    expect(titleAbove(enlarged)).toBeCloseTo(2 * titleAbove(fitted), 9);
  });

  it("keeps the end views clear right of the end chain and the overall width", () => {
    for (const type of ENDED) {
      for (const width of [3, 6, 12]) {
        const start = newDesign(inches(width), "in");
        const fitted = fittedOf(withJoint(start, jointOfType(start, type)));
        const { design, dimensions, view } = fitted;
        const shift = pinEndShift(
          design,
          usualReach(design, dimensions.fontSize).right,
          dimensions.fontSize,
        );
        const beyond = [...view.tails, ...view.pins]
          .flat()
          .map(([u]) => u)
          .filter((u) => u > shift + 1e-9);
        expect(beyond.length).toBeGreaterThan(0);
        expect(Math.min(...beyond)).toBeGreaterThan(dimensions.marked);
      }
    }
  });
});
