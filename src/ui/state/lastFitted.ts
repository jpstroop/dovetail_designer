import { useState } from "react";
import type { Evaluation } from "../../core/evaluate";
import type { Fitted } from "../../core/evaluate";

/**
 * The most recent evaluation that fitted: the evaluation itself when it fitted, else the last one
 * that did, or undefined when none has yet.
 */
export function useLastFitted(evaluation: Evaluation): Fitted | undefined {
  const [last, setLast] = useState<Fitted | undefined>(undefined);
  if (evaluation.kind === "fitted") {
    if (evaluation !== last) setLast(evaluation);
    return evaluation;
  }
  return last;
}
