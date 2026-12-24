import { DocumentError as SharedDocumentError } from "dtaw-common/core";
import { problemText } from "../fieldProblem";

/**
 * A document that can't be read. Its message, for the user, starts with the field at fault when
 * there is one: `width: required`.
 */
export class DocumentError extends SharedDocumentError {
  /** The field at fault, as a path from the document's root such as `designs.0.document.width`. */
  readonly field: string | undefined;

  constructor(problem: string, field?: string) {
    super(problemText({ message: problem, field }));
    this.field = field;
  }
}
