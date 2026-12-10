import type { DesignApp } from "dtaw-storage";
import type { Design } from "../../core/design/design";
import { parseCollection } from "../../core/document/collection";
import { serializeCollection } from "../../core/document/collection";
import { parseDocument } from "../../core/document/readDocument";
import { serializeDocument } from "../../core/document/writeDocument";
import { START } from "../state/designer";

/**
 * The designer as saving sees it: its designs, kept under `dovetail-designer` keys in the
 * browser, written and read as design documents, backed up as a designs file, and starting from
 * the 6″ through joint.
 */
export const DESIGN_APP: DesignApp<Design> = {
  namespace: "dovetail-designer",
  words: { singular: "design", plural: "designs" },
  codec: { serialize: serializeDocument, parse: parseDocument },
  backup: { serialize: serializeCollection, parse: parseCollection },
  defaults: START,
};
