import type { Design } from "../../core/design/design";
import { designFileName } from "../../core/design/designFileName";

/** The page title while printing, which browsers use to name a saved PDF: `…-layout`. */
export function printTitle(design: Design): string {
  return designFileName(design).replace(/\.json$/, "-layout");
}
