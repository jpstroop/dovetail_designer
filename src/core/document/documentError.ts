/**
 * A document that can't be read, with a message for the user and the field at fault, as a path
 * from the document's root, when there is one.
 */
export class DocumentError extends Error {
  override readonly name = "DocumentError";

  /** The field at fault, such as `designs.0.document.width`, when there is one. */
  readonly field: string | undefined;

  constructor(message: string, field?: string) {
    super(message);
    this.field = field;
  }
}
