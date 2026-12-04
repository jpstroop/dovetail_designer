/** A design that can't be drawn, with a message for the user and the document field at fault. */
export class DesignError extends Error {
  override readonly name = "DesignError";

  /** The field at fault, as a document path such as `layout.pin_width`, when there is one. */
  readonly field: string | undefined;

  constructor(message: string, field?: string) {
    super(field === undefined ? message : `${field}: ${message}`);
    this.field = field;
  }
}
