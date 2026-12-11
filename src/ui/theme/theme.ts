import { attempt } from "../../core/attempt";
import { UI } from "../uiConfig";

/** The color scheme: dark by default, light on request. */
export type Theme = "dark" | "light";

/**
 * The theme saved in this browser, or dark when none is saved or the browser refuses storage
 * with a `DOMException`. Any other error is a bug and is rethrown.
 */
export function loadTheme(storage: Pick<Storage, "getItem">): Theme {
  const saved = attempt(() => storage.getItem(UI.themeStorageKey), DOMException);
  return saved === "light" ? "light" : "dark";
}

/**
 * Saves the theme; a browser that refuses storage with a `DOMException` leaves it unsaved. Any
 * other error is a bug and is rethrown.
 */
export function saveTheme(storage: Pick<Storage, "setItem">, theme: Theme): void {
  attempt(() => {
    storage.setItem(UI.themeStorageKey, theme);
  }, DOMException);
}
