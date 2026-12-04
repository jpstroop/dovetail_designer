import { attempt } from "../../core/attempt";
import type { Design } from "../../core/design/design";
import { DocumentError } from "../../core/document/readDocument";
import { parseDocument } from "../../core/document/readDocument";

/** Where the current design is kept between visits, as a design document. */
export const DESIGN_STORAGE_KEY = "dovetail-designer-design";

/**
 * The design saved in this browser, or undefined when none is saved, storage is blocked or the
 * saved document can't be read.
 */
export function loadDesign(storage: Pick<Storage, "getItem">): Design | undefined {
  let text: string | null;
  try {
    text = storage.getItem(DESIGN_STORAGE_KEY);
  } catch {
    return undefined;
  }
  if (text === null) return undefined;
  const design = attempt(() => parseDocument(text), DocumentError);
  return design instanceof DocumentError ? undefined : design;
}

/** Saves the design's document; a blocked or full storage leaves it unsaved. */
export function saveDesign(storage: Pick<Storage, "setItem">, documentText: string): boolean {
  try {
    storage.setItem(DESIGN_STORAGE_KEY, documentText);
    return true;
  } catch {
    return false;
  }
}
