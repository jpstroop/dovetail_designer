import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../src/core/design/design";
import { parseCollection } from "../../src/core/document/collection";
import { serializeCollection } from "../../src/core/document/collection";
import { COLLECTION_SCHEMA } from "../../src/core/document/documentFormat";
import { writeDocument } from "../../src/core/document/writeDocument";
import { BACKUP_SCHEMA } from "../support/schemas";
import { readerTakes } from "../support/schemas";
import { validBackup } from "../support/schemas";

const UPDATED = "2026-12-01T10:00:00.000Z";
const DOCUMENT = writeDocument(newDesign(150, "mm"));

function backup(designs: unknown): Readonly<Record<string, unknown>> {
  return { format: "dovetail-designs", version: 1, designs };
}

function readerTakesBackup(value: unknown): boolean {
  return readerTakes(parseCollection, value);
}

describe("dovetail-designs.schema.json", () => {
  it("has the id the designer names in the backups it writes", () => {
    expect(BACKUP_SCHEMA["$id"]).toBe(COLLECTION_SCHEMA);
  });

  it("takes a backup as the designer writes it", () => {
    const text = serializeCollection([
      { name: "Box", saved: UPDATED, document: newDesign(150, "mm") },
      {
        name: "Chest",
        saved: UPDATED,
        document: {
          ...newDesign(609.6, "in"),
          joint: { type: "half_blind", lap: 4.7625 },
          layout: { type: "random", seed: 4, endPins: "custom", endPinWidth: 6.35 },
        },
      },
    ]);
    expect(validBackup(JSON.parse(text))).toBe(true);
    expect(validBackup(JSON.parse(serializeCollection([])))).toBe(true);
  });

  it.each<[string, unknown]>([
    ["no schema link", backup([])],
    ["another schema link", { ...backup([]), $schema: "other.json" }],
    [
      "a design that names its schema",
      backup([{ name: "A", updated: UPDATED, document: { ...DOCUMENT, $schema: "x" } }]),
    ],
    [
      "a time with an offset",
      backup([{ name: "A", updated: "2026-12-01T05:00:00-05:00", document: DOCUMENT }]),
    ],
  ])("takes, as the reader does, %s", (_, value) => {
    expect(validBackup(value)).toBe(true);
    expect(readerTakesBackup(value)).toBe(true);
  });

  it.each<[string, unknown]>([
    ["a list", []],
    ["a design document", DOCUMENT],
    ["no designs", { format: "dovetail-designs", version: 1 }],
    ["another version", { ...backup([]), version: 2 }],
    ["an unknown field", { ...backup([]), extra: 1 }],
    ["a schema link that isn't text", { ...backup([]), $schema: 1 }],
    ["designs that aren't a list", backup({})],
    ["an entry that isn't an object", backup([3])],
    ["an entry without a name", backup([{ updated: UPDATED, document: DOCUMENT }])],
    ["an entry without a time", backup([{ name: "A", document: DOCUMENT }])],
    ["an entry without a document", backup([{ name: "A", updated: UPDATED }])],
    [
      "an entry with an unknown field",
      backup([{ name: "A", updated: UPDATED, document: DOCUMENT, color: "red" }]),
    ],
    ["a name that isn't text", backup([{ name: 1, updated: UPDATED, document: DOCUMENT }])],
    ["a time that isn't text", backup([{ name: "A", updated: 0, document: DOCUMENT }])],
    [
      "a document that isn't a design",
      backup([{ name: "A", updated: UPDATED, document: { ...DOCUMENT, width: "x" } }]),
    ],
  ])("rejects, as the reader does, %s", (_, value) => {
    expect(validBackup(value)).toBe(false);
    expect(readerTakesBackup(value)).toBe(false);
  });

  it("leaves to the reader a time it can't read, since a schema can't say which times a browser reads", () => {
    const value = backup([{ name: "A", updated: "soon", document: DOCUMENT }]);
    expect(validBackup(value)).toBe(true);
    expect(readerTakesBackup(value)).toBe(false);
  });
});
