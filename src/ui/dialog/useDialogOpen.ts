import { useState } from "react";
import { flushSync } from "react-dom";

/**
 * Whether a dialog is open, `initially` or not, and a function that opens or closes it. The page
 * has changed by the time the function returns, so a dialog opened with a key opens during the key
 * press, and the browser shows where the focus is.
 */
export function useDialogOpen(initially: boolean): readonly [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(initially);
  const change = (next: boolean): void => {
    flushSync(() => {
      setOpen(next);
    });
  };
  return [open, change];
}
