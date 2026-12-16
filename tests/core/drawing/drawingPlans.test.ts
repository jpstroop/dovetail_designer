import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { drawingPlans } from "../../../src/core/drawing/drawingPlans";
import { fittedOf } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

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
});
