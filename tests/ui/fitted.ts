import type { Design } from "../../src/core/design/design";
import type { Fitted } from "../../src/core/evaluate";
import { evaluate } from "../../src/core/evaluate";

/** A design's evaluation, which must fit. */
export function fittedOf(design: Design): Fitted {
  const evaluation = evaluate(design);
  if (evaluation.kind === "failed") {
    throw new Error(evaluation.message);
  }
  return evaluation;
}
