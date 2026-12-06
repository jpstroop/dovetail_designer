import { useState } from "react";
import type { Evaluation } from "../../core/evaluate";
import type { Fitted } from "../../core/evaluate";

interface Kept {
  readonly design: number;
  readonly fitted: Fitted;
}

/**
 * The most recent evaluation that fitted: the evaluation itself when it fitted, else the last one
 * that did for the same design, or undefined when none has yet. `design` counts the designs
 * opened, so one opened later never shows another's joint.
 */
export function useLastFitted(evaluation: Evaluation, design: number): Fitted | undefined {
  const [last, setLast] = useState<Kept | undefined>(undefined);
  if (evaluation.kind === "fitted") {
    if (evaluation !== last?.fitted || design !== last.design) {
      setLast({ design, fitted: evaluation });
    }
    return evaluation;
  }
  return last?.design === design ? last.fitted : undefined;
}
