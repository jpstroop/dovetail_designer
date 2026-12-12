import type { FieldPath } from "../core/document/fieldPath";
import type { Evaluation } from "../core/evaluate";
import { capitalize } from "../core/capitalize";

/** The message to show beside a field when an evaluation failed because of it. */
export function problemAt(evaluation: Evaluation, field: FieldPath): string | undefined {
  if (evaluation.kind === "fitted" || evaluation.field !== field) {
    return undefined;
  }
  return capitalize(evaluation.message);
}

/** The message of a problem that names no field, to show over the views. */
export function generalProblem(evaluation: Evaluation): string | undefined {
  if (evaluation.kind === "fitted" || evaluation.field !== undefined) {
    return undefined;
  }
  return capitalize(evaluation.message);
}

/**
 * Whether an evaluation failed on a field under any of the given document paths: the path itself
 * or a field inside it.
 */
export function failsWithin(evaluation: Evaluation, paths: ReadonlyArray<FieldPath>): boolean {
  if (evaluation.kind === "fitted") {
    return false;
  }
  const { field } = evaluation;
  return (
    field !== undefined && paths.some((path) => field === path || field.startsWith(`${path}.`))
  );
}
