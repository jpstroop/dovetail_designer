import { useEffect } from "react";
import type { Design } from "../../core/design/design";
import { printTitle } from "../../core/print/printTitle";

/**
 * Titles the page after a design while it prints, so a saved PDF takes the design's name, and
 * puts the page's own title back after.
 */
export function usePrintTitle(design: Design): void {
  const pageTitle = printTitle(design);
  useEffect(() => {
    const title = document.title;
    const before = (): void => {
      document.title = pageTitle;
    };
    const after = (): void => {
      document.title = title;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return (): void => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [pageTitle]);
}
