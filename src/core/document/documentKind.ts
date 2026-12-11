import { attempt } from "dtaw-common/core";
import { COLLECTION_FORMAT } from "./documentFormat";
import { DOCUMENT_FORMAT } from "./documentFormat";
import { isFields } from "./fields";

/** What a file holds: one design document, or a file of several designs. */
export type DocumentKind = "design" | "collection";

/** What a file's text holds, by the format it names, or undefined for anything else. */
export function documentKind(source: string): DocumentKind | undefined {
  const parsed = attempt((): unknown => JSON.parse(source), SyntaxError);
  if (parsed instanceof SyntaxError || !isFields(parsed)) {
    return undefined;
  }
  switch (parsed["format"]) {
    case DOCUMENT_FORMAT:
      return "design";
    case COLLECTION_FORMAT:
      return "collection";
    default:
      return undefined;
  }
}
