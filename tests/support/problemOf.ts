import { DesignError } from "../../src/core/design/designError";
import { DocumentError } from "../../src/core/document/documentError";
import { problemText } from "../../src/core/fieldProblem";
import { ParseError } from "../../src/core/parseError";

/**
 * What `run` throws, as the user is shown it: the field at fault, if any, before the message.
 * Fails when `run` throws nothing or throws anything else.
 */
export function problemOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof DesignError || error instanceof DocumentError) {
      return problemText(error);
    }
    if (error instanceof ParseError) {
      return error.message;
    }
    throw error;
  }
  throw new Error("Nothing was thrown.");
}
