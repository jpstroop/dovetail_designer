import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

Object.defineProperty(Element.prototype, "setPointerCapture", {
  value: () => undefined,
  configurable: true,
});
Object.defineProperty(Element.prototype, "releasePointerCapture", {
  value: () => undefined,
  configurable: true,
});

/** jsdom has no modal dialogs; opening and closing set and clear `open`, as browsers do. */
Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
  value(this: HTMLDialogElement) {
    this.open = true;
  },
  configurable: true,
});
Object.defineProperty(HTMLDialogElement.prototype, "close", {
  value(this: HTMLDialogElement) {
    this.open = false;
  },
  configurable: true,
});

/** jsdom has no WebGL; a canvas gives no context, as in a browser without it. */
Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
  value: () => null,
  configurable: true,
});

/** jsdom has no media queries; none match or change, as on a screen with no preferences. */
Object.defineProperty(window, "matchMedia", {
  value: (
    query: string,
  ): Pick<MediaQueryList, "media" | "matches" | "addEventListener" | "removeEventListener"> => ({
    media: query,
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }),
  configurable: true,
});

/** An in-memory local storage; Node's own global would otherwise shadow jsdom's. */
class MemoryStorage implements Storage {
  readonly #items = new Map<string, string>();

  get length(): number {
    return this.#items.size;
  }

  clear(): void {
    this.#items.clear();
  }

  getItem(key: string): string | null {
    return this.#items.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.#items.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.#items.delete(key);
  }

  setItem(key: string, value: string): void {
    this.#items.set(key, value);
  }
}

const storage = new MemoryStorage();
Object.defineProperty(window, "localStorage", { value: storage, configurable: true });
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
