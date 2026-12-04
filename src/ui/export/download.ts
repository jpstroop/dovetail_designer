import type { Design } from "../../core/design/design";
import { designFileName } from "../../core/design/designFileName";

/** The page title while printing, which browsers use to name a saved PDF: `…-layout`. */
export function printTitle(design: Design): string {
  return designFileName(design).replace(/\.json$/, "-layout");
}

/** Saves text as a file of the given type through a temporary object URL. */
export function downloadText(text: string, name: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
