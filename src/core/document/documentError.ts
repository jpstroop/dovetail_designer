/** A document that can't be read, with a message for the user naming the field at fault. */
export class DocumentError extends Error {
  override readonly name = "DocumentError";
}
