import { UI } from "../uiConfig";

/** The color scheme: dark by default, light on request. */
export type Theme = "dark" | "light";

/** The theme saved in this browser, or dark when none is saved or storage is blocked. */
export function loadTheme(storage: Pick<Storage, "getItem">): Theme {
  try {
    return storage.getItem(UI.themeStorageKey) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/** Saves the theme; blocked storage leaves it unsaved. */
export function saveTheme(storage: Pick<Storage, "setItem">, theme: Theme): void {
  try {
    storage.setItem(UI.themeStorageKey, theme);
  } catch {
    return;
  }
}
