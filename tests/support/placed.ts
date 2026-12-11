import type { Design } from "../../src/core/design/design";
import { settle } from "../../src/core/design/design";
import type { ViewPlacement } from "../../src/core/drawing/viewPlacement";
import { viewPlacement } from "../../src/core/drawing/viewPlacement";

/** Where a test design's extra views sit, which it must have. */
export function placed(design: Design): ViewPlacement {
  const placement = viewPlacement(settle(design));
  if (placement === undefined) {
    throw new Error("No views beside the main one.");
  }
  return placement;
}
