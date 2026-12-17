import type { Design } from "../../src/core/design/design";
import { settle } from "../../src/core/design/design";
import { usualFontSize } from "../../src/core/drawing/dimensionPlan";
import { usualReach } from "../../src/core/drawing/layoutView";
import type { ViewPlacement } from "../../src/core/drawing/viewPlacement";
import { viewPlacement } from "../../src/core/drawing/viewPlacement";

/** Where a test design's extra views sit, which it must have, with the main view's usual reach. */
export function placed(design: Design): ViewPlacement {
  const settled = settle(design);
  const fontSize = usualFontSize(settled.width);
  const placement = viewPlacement(settled, usualReach(settled, fontSize).right, 0, fontSize);
  if (placement === undefined) {
    throw new Error("No views beside the main one.");
  }
  return placement;
}
