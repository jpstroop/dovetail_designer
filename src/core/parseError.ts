/**
 * A value that can't be read as what it should be, such as a length written wrongly, with a
 * message for the user. Whoever reads it knows which field it came from.
 */
export class ParseError extends Error {
  override readonly name = "ParseError";
}
