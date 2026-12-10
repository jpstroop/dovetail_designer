import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { parseCollection } from "../../../src/core/document/collection";
import { serializeCollection } from "../../../src/core/document/collection";
import { DocumentError } from "../../../src/core/document/documentError";
import { serializeDocument } from "../../../src/core/document/writeDocument";
import { exportDesigns } from "../../../src/ui/state/designCollection";
import { findSaved } from "../../../src/ui/state/designCollection";
import { importDesigns } from "../../../src/ui/state/designCollection";
import { importMessage } from "../../../src/ui/state/designCollection";
import { localDesignStore } from "../../../src/ui/state/localDesignStore";
import { fixedClock } from "./memoryStorage";
import { memoryStorage } from "./memoryStorage";

const small = newDesign(100, "mm");
const large = newDesign(200, "mm");

function emptyStore() {
  return localDesignStore(memoryStorage(), fixedClock());
}

describe("exportDesigns", () => {
  it("writes every saved design to one file, the most recently changed first", async () => {
    const store = emptyStore();
    const one = await store.save({ name: "Small", text: serializeDocument(small) });
    const two = await store.save({ name: "Large", text: serializeDocument(large) });
    expect(parseCollection(await exportDesigns(store))).toEqual([
      { name: "Large", saved: two.updated, document: large },
      { name: "Small", saved: one.updated, document: small },
    ]);
  });

  it("names a saved design it can't read", async () => {
    const store = emptyStore();
    await store.save({ name: "Bad", text: "{}" });
    await expect(exportDesigns(store)).rejects.toThrow(/^“Bad” can’t be read: format: /);
    await expect(exportDesigns(store)).rejects.toThrow(DocumentError);
  });
});

describe("importDesigns", () => {
  it("adds designs, keeping their times, and skips ones already saved", async () => {
    const store = emptyStore();
    await store.save({ name: "Small", text: serializeDocument(small) });
    const file = serializeCollection([
      { name: "Small", saved: "2020-01-01T00:00:00.000Z", document: small },
      { name: "Small", saved: "2020-01-01T00:00:00.000Z", document: large },
      { name: "Other", saved: "2020-01-02T00:00:00.000Z", document: small },
      { name: "Other", saved: "2020-01-02T00:00:00.000Z", document: small },
    ]);
    expect(await importDesigns(store, file)).toEqual({
      added: ["Small (2)", "Other"],
      skipped: ["Small", "Other"],
    });
    const names = (await store.list()).map(({ name, updated }) => `${name} ${updated}`);
    expect(names).toEqual([
      "Small 2026-12-01T10:01:00.000Z",
      "Other 2020-01-02T00:00:00.000Z",
      "Small (2) 2020-01-01T00:00:00.000Z",
    ]);
    expect(await importDesigns(store, file)).toEqual({
      added: ["Small (3)"],
      skipped: ["Small", "Other", "Other"],
    });
  });

  it("adds nothing from a malformed file", async () => {
    const store = emptyStore();
    await expect(importDesigns(store, "{}")).rejects.toThrow(/^format: /);
    expect(await store.list()).toEqual([]);
  });
});

describe("findSaved", () => {
  it("finds the design saved with this name and document", async () => {
    const store = emptyStore();
    const text = serializeDocument(small);
    const saved = await store.save({ name: "Small", text });
    expect(await findSaved(store, "Small", text)).toEqual({ ...saved, text });
    expect(await findSaved(store, "Other", text)).toBeUndefined();
    expect(await findSaved(store, "Small", serializeDocument(large))).toBeUndefined();
  });
});

describe("importMessage", () => {
  it("says what was added and what was skipped", () => {
    expect(importMessage({ added: [], skipped: [] })).toBe("The file holds no designs.");
    expect(importMessage({ added: ["A"], skipped: [] })).toBe("Added 1 design: “A”.");
    expect(importMessage({ added: ["A", "B", "C"], skipped: ["D", "E"] })).toBe(
      "Added 3 designs: “A”, “B”, and “C”. Skipped 2 designs already saved: “D” and “E”.",
    );
    expect(importMessage({ added: [], skipped: ["D"] })).toBe(
      "No designs added. Skipped 1 design already saved: “D”.",
    );
  });

  it("only counts more than three", () => {
    expect(importMessage({ added: ["A", "B", "C", "D"], skipped: ["E", "F", "G", "H"] })).toBe(
      "Added 4 designs. Skipped 4 already saved.",
    );
  });
});
