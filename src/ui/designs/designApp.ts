import type { DesignApp } from "dtaw-common";
import { DocumentError as UnreadableDocument } from "dtaw-common";
import { attempt } from "dtaw-common/core";
import { problemText } from "../../core/fieldProblem";
import type { Design } from "../../core/design/design";
import { DESIGN_NAMESPACE } from "../../core/design/designFileName";
import { parseCollection } from "../../core/document/collection";
import { serializeCollection } from "../../core/document/collection";
import { DocumentError } from "../../core/document/documentError";
import { parseDocument } from "../../core/document/readDocument";
import { serializeDocument } from "../../core/document/writeDocument";
import { START } from "../state/designer";

function forSaving<T>(parse: (text: string) => T): (text: string) => T {
  return (text) => {
    const read = attempt(() => parse(text), DocumentError);
    if (read instanceof DocumentError) {
      throw new UnreadableDocument(problemText(read), { cause: read });
    }
    return read;
  };
}

/**
 * The designer as saving sees it: its designs, kept under `dovetail-designer` keys in the
 * browser, written and read as design documents, backed up as a designs file, and starting from
 * the 6″ through joint. A document or backup that can't be read throws saving's own
 * `DocumentError`, with the reader's message, so saving shows the message to the user.
 */
export const DESIGN_APP: DesignApp<Design> = {
  namespace: DESIGN_NAMESPACE,
  words: { singular: "design", plural: "designs" },
  codec: { serialize: serializeDocument, parse: forSaving(parseDocument) },
  backup: { serialize: serializeCollection, parse: forSaving(parseCollection) },
  defaults: START,
};
