import { guarded } from "./localDesignStore";

/** Where the id of the design last open in this browser is kept. */
export const OPEN_DESIGN_KEY = "dovetail-designer-open";

/** The id of the design last open in this browser, or undefined when none is remembered. */
export function loadOpenId(storage: Pick<Storage, "getItem">): string | undefined {
  return guarded(() => storage.getItem(OPEN_DESIGN_KEY)) ?? undefined;
}

/** Remembers the design open now, to open it again on the next visit. */
export function saveOpenId(storage: Pick<Storage, "setItem">, id: string): void {
  guarded(() => {
    storage.setItem(OPEN_DESIGN_KEY, id);
  });
}
