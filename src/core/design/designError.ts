import type { FieldPath } from "../document/fieldPath";

/**
 * A design that breaks a rule, so it can't be drawn, with a message for the user and the
 * document field at fault, when there is one.
 */
export class DesignError extends Error {
  override readonly name = "DesignError";

  /** The field at fault, when there is one. */
  readonly field: FieldPath | undefined;

  constructor(message: string, field?: FieldPath) {
    super(message);
    this.field = field;
  }
}
