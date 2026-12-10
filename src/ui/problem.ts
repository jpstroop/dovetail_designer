import type { Evaluation } from "../core/evaluate";

/** A problem with a design: its message and the document field at fault, when there is one. */
export interface Problem {
  readonly message: string;
  readonly field: string | undefined;
}

/** A problem's message without the field it names, for showing beside that field. */
export function plainMessage({ message, field }: Problem): string {
  const prefix = field === undefined ? "" : `${field}: `;
  const text = message.startsWith(prefix) ? message.slice(prefix.length) : message;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The message to show beside a field when an evaluation failed because of it. */
export function problemAt(evaluation: Evaluation, field: string): string | undefined {
  if (evaluation.kind === "fitted" || evaluation.field !== field) {
    return undefined;
  }
  return plainMessage(evaluation);
}

/** The message of a problem that names no field, to show over the views. */
export function generalProblem(evaluation: Evaluation): string | undefined {
  if (evaluation.kind === "fitted" || evaluation.field !== undefined) {
    return undefined;
  }
  return plainMessage(evaluation);
}

/**
 * Whether an evaluation failed on a field under any of the given document paths: the path itself
 * or a field inside it.
 */
export function failsWithin(evaluation: Evaluation, paths: ReadonlyArray<string>): boolean {
  if (evaluation.kind === "fitted") {
    return false;
  }
  const { field } = evaluation;
  return (
    field !== undefined && paths.some((path) => field === path || field.startsWith(`${path}.`))
  );
}
