import { fireEvent } from "@testing-library/react";

/** Cancels an open dialog as a browser does when Escape is pressed. */
export function pressEscape(dialog: HTMLElement): void {
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
}
