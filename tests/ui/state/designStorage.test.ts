import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { serializeDocument } from "../../../src/core/document/writeDocument";
import { DESIGN_STORAGE_KEY } from "../../../src/ui/state/designStorage";
import { loadDesign } from "../../../src/ui/state/designStorage";
import { saveDesign } from "../../../src/ui/state/designStorage";

function memory(): Pick<Storage, "getItem" | "setItem"> {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

const blocked: Pick<Storage, "getItem" | "setItem"> = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("design storage", () => {
  it("round-trips a design as its document", () => {
    const design = newDesign(150, "mm");
    const text = serializeDocument(design);
    const storage = memory();
    expect(saveDesign(storage, text)).toBe(true);
    expect(storage.getItem(DESIGN_STORAGE_KEY)).toBe(text);
    expect(loadDesign(storage)).toEqual(design);
  });

  it("gives nothing when none is saved, storage is blocked or the document is bad", () => {
    expect(loadDesign(memory())).toBeUndefined();
    expect(loadDesign(blocked)).toBeUndefined();
    expect(saveDesign(blocked, "{}")).toBe(false);
    const storage = memory();
    storage.setItem(DESIGN_STORAGE_KEY, "{ not json");
    expect(loadDesign(storage)).toBeUndefined();
  });

  it("gives nothing for a document that isn't an object", () => {
    expect(loadDesign({ getItem: () => "null" })).toBeUndefined();
  });
});
