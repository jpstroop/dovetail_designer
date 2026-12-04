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
  if (evaluation.kind === "fitted" || evaluation.field !== field) return undefined;
  return plainMessage(evaluation);
}
