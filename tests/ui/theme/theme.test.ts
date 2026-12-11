import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { loadTheme } from "../../../src/ui/theme/theme";
import { saveTheme } from "../../../src/ui/theme/theme";
import { UI } from "../../../src/ui/uiConfig";

function storageThrowing(error: Error): Pick<Storage, "getItem" | "setItem"> {
  return {
    getItem: (): string | null => {
      throw error;
    },
    setItem: (): void => {
      throw error;
    },
  };
}

const blocked = storageThrowing(new DOMException("The operation is insecure.", "SecurityError"));

describe("theme storage", () => {
  it("defaults to dark and reads a saved light theme", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string): string | null => store.get(key) ?? null,
      setItem: (key: string, value: string): void => {
        store.set(key, value);
      },
    };
    expect(loadTheme(storage)).toBe("dark");
    saveTheme(storage, "light");
    expect(store.get(UI.themeStorageKey)).toBe("light");
    expect(loadTheme(storage)).toBe("light");
    store.set(UI.themeStorageKey, "purple");
    expect(loadTheme(storage)).toBe("dark");
  });

  it("falls back to dark, and leaves the theme unsaved, when storage is blocked", () => {
    expect(loadTheme(blocked)).toBe("dark");
    expect(() => {
      saveTheme(blocked, "light");
    }).not.toThrow();
  });

  it("rethrows anything but the browser refusing storage", () => {
    const broken = storageThrowing(new TypeError("broken"));
    expect(() => loadTheme(broken)).toThrow(/^broken$/);
    expect(() => {
      saveTheme(broken, "light");
    }).toThrow(/^broken$/);
  });
});
